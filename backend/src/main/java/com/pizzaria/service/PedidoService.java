package com.pizzaria.service;

import com.pizzaria.dto.request.CriarPedidoRequest;
import com.pizzaria.dto.request.ItemPedidoRequest;
import com.pizzaria.dto.response.PedidoProntoResponse;
import com.pizzaria.dto.response.PedidoResponse;
import com.pizzaria.entity.Comanda;
import com.pizzaria.dto.response.StatusEntregaResponse;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.OrigemPedido;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.StatusPedido;
import com.pizzaria.exception.ProdutoIndisponivelException;
import com.pizzaria.exception.ProdutoInvalidoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.PedidoMapper;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.MesaRepository;
import com.pizzaria.repository.PedidoRepository;
import com.pizzaria.repository.ProdutoRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PedidoService {

    public static final String MENSAGEM_PRODUTO_NAO_ENCONTRADO = "Produto nao encontrado";

    public static final String MENSAGEM_PEDIDO_NAO_ENCONTRADO = "Pedido nao encontrado";

    public static final String MENSAGEM_PRODUTO_INDISPONIVEL = "Produto indisponivel";

    public static final String TOPICO_FILA_PEDIDOS = "/topic/pedidos/fila";

    public static final String TOPICO_GARCOM_PEDIDOS_PRONTOS = "/topic/garcom/pedidos-prontos";

    public static final String TOPICO_ENTREGA_PEDIDO = "/topic/entrega/pedidos/";

    private final ComandaRepository comandaRepository;
    private final MesaRepository mesaRepository;
    private final ProdutoRepository produtoRepository;
    private final PedidoRepository pedidoRepository;
    private final PedidoMapper pedidoMapper;
    private final SimpMessagingTemplate mensageria;
    private final FilaPedidosService filaPedidosService;
    private final PushService pushService;
    private final AvisoFilaCozinha avisoFila;

    @Transactional
    public PedidoResponse criarPresencial(UUID comandaId, CriarPedidoRequest requisicao) {
        Comanda comanda = comandaRepository.findById(comandaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(ComandaService.MENSAGEM_COMANDA_NAO_ENCONTRADA));
        comanda.exigirAberta();
        List<ItemPedido> itens = requisicao.itens().stream().map(this::montarItem).toList();
        Pedido pedido = pedidoRepository.save(Pedido.presencial(comandaId, itens));
        comanda.somarAoTotal(pedido.getValorTotal());
        PedidoResponse resposta = pedidoMapper.paraResponse(pedido);
        mensageria.convertAndSend(TOPICO_FILA_PEDIDOS, filaPedidosService.paraFila(pedido));
        return resposta;
    }

    @Transactional
    public PedidoResponse atualizarStatus(UUID pedidoId, StatusPedido novoStatus) {
        Pedido pedido = pedidoRepository.findById(pedidoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_PEDIDO_NAO_ENCONTRADO));
        pedido.avancarPara(novoStatus);
        avisoFila.statusMudou(pedido);
        if (novoStatus == StatusPedido.PRONTO) {
            notificarGarcomPedidoPronto(pedido);
        }
        if (pedido.getOrigem() == OrigemPedido.ENTREGA) {
            mensageria.convertAndSend(TOPICO_ENTREGA_PEDIDO + pedido.getId(),
                    new StatusEntregaResponse(pedido.getId(), pedido.getStatus()));
        }
        return pedidoMapper.paraResponse(pedido);
    }

    @Transactional(readOnly = true)
    public List<PedidoProntoResponse> listarProntos() {
        return pedidoRepository.findByStatusInOrderByRegistradoEmAsc(List.of(StatusPedido.PRONTO)).stream()
                .sorted(Comparator.comparing(Pedido::getFinalizadoEm, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::paraAvisoDePronto)
                .flatMap(Optional::stream)
                .toList();
    }

    private void notificarGarcomPedidoPronto(Pedido pedido) {
        paraAvisoDePronto(pedido).ifPresent(aviso -> {
            mensageria.convertAndSend(TOPICO_GARCOM_PEDIDOS_PRONTOS, aviso);
            pushService.avisarTodos("Pedido pronto - " + rotuloMesa(aviso.numeroMesa()), aviso.descricao(), "/garcom",
                    "pedido-" + aviso.pedidoId());
        });
    }

    private static String rotuloMesa(Integer numero) {
        return numero == null ? "Balcão" : String.format("Mesa %02d", numero);
    }

    private Optional<PedidoProntoResponse> paraAvisoDePronto(Pedido pedido) {
        if (pedido.getComandaId() == null) {
            return Optional.empty();
        }
        return comandaRepository.findById(pedido.getComandaId())
                .filter(comanda -> comanda.getMesaId() != null)
                .flatMap(comanda -> mesaRepository.findById(comanda.getMesaId()))
                .map(mesa -> new PedidoProntoResponse(pedido.getId(), mesa.getNumero(), descreverItens(pedido)));
    }

    private String descreverItens(Pedido pedido) {
        Set<UUID> produtoIds = pedido.getItens().stream().flatMap(item -> item.produtosEnvolvidos().stream())
                .collect(Collectors.toSet());
        Map<UUID, String> nomes = produtoRepository.findAllById(produtoIds).stream()
                .collect(Collectors.toMap(Produto::getId, Produto::getNome, (primeiro, segundo) -> primeiro));
        return DescricaoPedido.descrever(pedido, nomes);
    }

    public List<ItemPedido> montarItens(List<ItemPedidoRequest> itens) {
        return itens.stream().map(this::montarItem).toList();
    }

    private ItemPedido montarItem(ItemPedidoRequest item) {
        if (item.sabores() != null && !item.sabores().isEmpty()) {
            return montarPizza(item);
        }
        if (item.bordaId() != null) {
            throw new ProdutoInvalidoException(ItemPedido.MENSAGEM_BORDA_SOMENTE_PIZZA);
        }
        return ItemPedido.de(buscarDisponivel(item.produtoId()), item.quantidade(), item.observacao(), item.tamanho());
    }

    private ItemPedido montarPizza(ItemPedidoRequest item) {
        List<Produto> sabores = item.sabores().stream().map(this::buscarDisponivel).toList();
        Produto borda = item.bordaId() == null ? null : buscarDisponivel(item.bordaId());
        return ItemPedido.pizza(sabores, borda, item.tamanho(), item.quantidade(), item.observacao());
    }

    private Produto buscarDisponivel(UUID produtoId) {
        Produto produto = produtoRepository.findById(produtoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_PRODUTO_NAO_ENCONTRADO));
        if (!produto.isDisponivel()) {
            throw new ProdutoIndisponivelException(MENSAGEM_PRODUTO_INDISPONIVEL);
        }
        return produto;
    }
}
