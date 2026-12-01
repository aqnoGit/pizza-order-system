package com.pizzaria.service;

import com.pizzaria.dto.request.CriarPedidoEntregaRequest;
import com.pizzaria.dto.response.EntregaPedidoResponse;
import com.pizzaria.dto.response.EntregaPedidoResponse.ItemEntregaResponse;
import com.pizzaria.dto.response.StatusEntregaResponse;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.OrigemPedido;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.StatusPedido;
import com.pizzaria.exception.ProdutoInvalidoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.PedidoRepository;
import com.pizzaria.repository.ProdutoRepository;
import java.math.BigDecimal;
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
public class EntregaService {

    public static final BigDecimal TAXA_ENTREGA = new BigDecimal("5.00");

    public static final String MENSAGEM_PEDIDO_NAO_ENCONTRADO = "Pedido nao encontrado";

    public static final String MENSAGEM_SO_BEBIDAS = "O pedido precisa ter pelo menos uma pizza ou um calzone";

    private final ComandaRepository comandaRepository;
    private final PedidoRepository pedidoRepository;
    private final ProdutoRepository produtoRepository;
    private final PedidoService pedidoService;
    private final FilaPedidosService filaPedidosService;
    private final SimpMessagingTemplate mensageria;

    @Transactional
    public EntregaPedidoResponse criar(UUID clienteId, CriarPedidoEntregaRequest requisicao) {
        List<ItemPedido> itens = pedidoService.montarItens(requisicao.itens());
        exigirPizzaOuCalzone(itens);
        boolean retirada = requisicao.ehRetirada();
        Comanda comanda = comandaRepository.save(Comanda.entrega(clienteId,
                retirada ? null : requisicao.endereco().paraTexto(), retirada ? BigDecimal.ZERO : TAXA_ENTREGA,
                requisicao.pagamento(), requisicao.observacao()));
        Pedido pedido = pedidoRepository.save(Pedido.entrega(comanda.getId(), itens));
        comanda.somarAoTotal(pedido.getValorTotal());
        mensageria.convertAndSend(PedidoService.TOPICO_FILA_PEDIDOS, filaPedidosService.paraFila(pedido));
        return paraResponse(comanda, pedido);
    }

    @Transactional(readOnly = true)
    public List<EntregaPedidoResponse> listar(UUID clienteId) {
        return comandaRepository.findByClienteIdOrderByAbertaEmDesc(clienteId).stream()
                .flatMap(comanda -> pedidoRepository.findByComandaId(comanda.getId()).stream()
                        .map(pedido -> paraResponse(comanda, pedido)))
                .toList();
    }

    @Transactional(readOnly = true)
    public EntregaPedidoResponse buscar(UUID clienteId, UUID pedidoId) {
        Pedido pedido = pedidoDeEntrega(pedidoId);
        Comanda comanda = comandaDo(pedido);
        if (!clienteId.equals(comanda.getClienteId())) {
            throw new RecursoNaoEncontradoException(MENSAGEM_PEDIDO_NAO_ENCONTRADO);
        }
        return paraResponse(comanda, pedido);
    }

    @Transactional
    public EntregaPedidoResponse marcarEntregue(UUID pedidoId, String observacaoDaEntrega) {
        Pedido pedido = pedidoDeEntrega(pedidoId);
        Comanda comanda = comandaDo(pedido);
        pedido.avancarPara(StatusPedido.ENTREGUE);
        comanda.fechar(comanda.getValorTotal(), juntarObservacoes(comanda.getObservacao(), observacaoDaEntrega));
        mensageria.convertAndSend(PedidoService.TOPICO_ENTREGA_PEDIDO + pedido.getId(),
                new StatusEntregaResponse(pedido.getId(), pedido.getStatus()));
        return paraResponse(comanda, pedido);
    }

    private void exigirPizzaOuCalzone(List<ItemPedido> itens) {
        Set<UUID> produtoIds = itens.stream().map(ItemPedido::getProdutoId).collect(Collectors.toSet());
        Map<UUID, String> categorias = produtoRepository.findAllById(produtoIds).stream()
                .collect(Collectors.toMap(Produto::getId, produto -> String.valueOf(produto.getCategoria()),
                        (primeira, segunda) -> primeira));
        boolean temComida = itens.stream().anyMatch(item -> item.getTamanho() != null
                || categorias.getOrDefault(item.getProdutoId(), "").toLowerCase().matches(".*(pizza|calzone).*"));
        if (!temComida) {
            throw new ProdutoInvalidoException(MENSAGEM_SO_BEBIDAS);
        }
    }

    private static String juntarObservacoes(String doCliente, String daEntrega) {
        if (daEntrega == null || daEntrega.isBlank()) {
            return doCliente;
        }
        String entrega = "Entrega: " + daEntrega.trim();
        return doCliente == null || doCliente.isBlank() ? entrega : doCliente + " | " + entrega;
    }

    private Pedido pedidoDeEntrega(UUID pedidoId) {
        return pedidoRepository.findById(pedidoId)
                .filter(pedido -> pedido.getOrigem() == OrigemPedido.ENTREGA)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_PEDIDO_NAO_ENCONTRADO));
    }

    private Comanda comandaDo(Pedido pedido) {
        return Optional.ofNullable(pedido.getComandaId())
                .flatMap(comandaRepository::findById)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_PEDIDO_NAO_ENCONTRADO));
    }

    private EntregaPedidoResponse paraResponse(Comanda comanda, Pedido pedido) {
        Set<UUID> produtoIds = pedido.getItens().stream().map(ItemPedido::getProdutoId).collect(Collectors.toSet());
        Map<UUID, Produto> produtos = produtoRepository.findAllById(produtoIds).stream()
                .collect(Collectors.toMap(Produto::getId, produto -> produto, (primeiro, segundo) -> primeiro));
        List<ItemEntregaResponse> itens = pedido.getItens().stream()
                .map(item -> new ItemEntregaResponse(nomeDoItem(item, produtos), item.getQuantidade(), item.subtotal(),
                        item.getTamanho() == null ? null : item.getTamanho().name(), categoriaDoItem(item, produtos),
                        item.getProdutoId(), List.copyOf(item.getSaboresIds()), item.getBordaId(),
                        item.getObservacao()))
                .toList();
        BigDecimal subtotal = pedido.getValorTotal();
        return new EntregaPedidoResponse(pedido.getId(), pedido.getRegistradoEm(), statusDoCliente(pedido.getStatus()),
                itens, comanda.getEndereco(), comanda.getFormaPagamento(), comanda.getObservacao(), subtotal,
                comanda.getTaxaEntrega(), subtotal.add(comanda.getTaxaEntrega()), comanda.getEndereco() == null,
                pedido.getInicioPreparo(), pedido.getFinalizadoEm(), pedido.getEntregueEm());
    }

    private String nomeDoItem(ItemPedido item, Map<UUID, Produto> produtos) {
        Produto produto = produtos.get(item.getProdutoId());
        return produto == null ? "Item" : produto.getNome();
    }

    private String categoriaDoItem(ItemPedido item, Map<UUID, Produto> produtos) {
        Produto produto = produtos.get(item.getProdutoId());
        return produto == null ? null : produto.getCategoria();
    }

    static String statusDoCliente(StatusPedido status) {
        return switch (status) {
            case REGISTRADO -> "RECEBIDO";
            case EM_PREPARO, NO_FORNO -> "EM_PREPARO";
            case PRONTO -> "SAIU_PARA_ENTREGA";
            case ENTREGUE -> "ENTREGUE";
        };
    }
}
