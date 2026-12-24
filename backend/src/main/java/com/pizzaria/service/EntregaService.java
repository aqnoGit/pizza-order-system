package com.pizzaria.service;

import com.pizzaria.dto.request.CriarPedidoEntregaRequest;
import com.pizzaria.dto.response.EntregaPedidoResponse;
import com.pizzaria.dto.response.StatusEntregaResponse;
import com.pizzaria.entity.Caixa;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.FormaPagamento;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.OrigemPedido;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.StatusCaixa;
import com.pizzaria.entity.StatusPedido;
import com.pizzaria.exception.ProdutoInvalidoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.EntregaPedidoMapper;
import com.pizzaria.repository.CaixaRepository;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.PedidoRepository;
import com.pizzaria.repository.ProdutoRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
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

    public static final String MENSAGEM_PEDIDO_NAO_ENCONTRADO = "Pedido nao encontrado";

    public static final String MENSAGEM_SO_BEBIDAS = "O pedido precisa ter pelo menos uma pizza ou um calzone";

    private static final Set<FormaPagamento> PAGAMENTOS_ANTECIPADOS = Set.of(FormaPagamento.PIX, FormaPagamento.CARTAO);

    private final ComandaRepository comandaRepository;
    private final PedidoRepository pedidoRepository;
    private final ProdutoRepository produtoRepository;
    private final CaixaRepository caixaRepository;
    private final PedidoService pedidoService;
    private final PromocaoService promocaoService;
    private final FuncionamentoService funcionamentoService;
    private final DadosPizzariaService dadosPizzariaService;
    private final FilaPedidosService filaPedidosService;
    private final SimpMessagingTemplate mensageria;
    private final AvisoFilaCozinha avisoFila;
    private final EntregaPedidoMapper entregaPedidoMapper;
    private final PontosService pontosService;

    @Transactional
    public EntregaPedidoResponse criar(UUID clienteId, CriarPedidoEntregaRequest requisicao) {
        funcionamentoService.exigirAberta();
        List<ItemPedido> itens = new ArrayList<>(pedidoService.montarItens(requisicao.itensOuVazio()));
        pontosService.aplicarTrocas(requisicao.itensOuVazio(), itens);
        itens.addAll(promocaoService.montarItens(requisicao.promocoesOuVazio()));
        exigirPizzaOuCalzone(itens);
        boolean retirada = requisicao.ehRetirada();
        BigDecimal taxa = retirada ? BigDecimal.ZERO : dadosPizzariaService.taxaEntrega();
        Comanda comanda = comandaRepository.save(Comanda.entrega(clienteId,
                retirada ? null : requisicao.endereco().paraTexto(), taxa,
                requisicao.pagamento(), requisicao.observacao()));
        if (requisicao.pagaCartaoNaEntrega()) {
            comanda.cobrarCartaoNaEntrega();
        }
        // Pix e cartão pelo link esperam o pagamento; cartão na maquininha vai direto para a cozinha.
        // Tudo trocado por pontos e sem taxa: não há o que pagar, vai direto também.
        BigDecimal aPagar = itens.stream().map(ItemPedido::subtotal).reduce(taxa, BigDecimal::add);
        boolean pagaAntes = PAGAMENTOS_ANTECIPADOS.contains(requisicao.pagamento()) && !requisicao.pagaCartaoNaEntrega()
                && aPagar.signum() > 0;
        Pedido pedido = pedidoRepository.save(pagaAntes
                ? Pedido.entregaAguardandoPagamento(comanda.getId(), itens)
                : Pedido.entrega(comanda.getId(), itens));
        pontosService.resgatar(clienteId, pedido);
        comanda.somarAoTotal(pedido.getValorTotal());
        if (requisicao.trocoPara() != null) {
            comanda.levarTrocoPara(requisicao.trocoPara());
        }
        if (!pedido.aguardaPagamento()) {
            mensageria.convertAndSend(PedidoService.TOPICO_FILA_PEDIDOS, filaPedidosService.paraFila(pedido));
        }
        return entregaPedidoMapper.paraResponse(comanda, pedido);
    }

    @Transactional(readOnly = true)
    public List<EntregaPedidoResponse> listar(UUID clienteId) {
        return comandaRepository.findByClienteIdOrderByAbertaEmDesc(clienteId).stream()
                .flatMap(comanda -> pedidoRepository.findByComandaId(comanda.getId()).stream()
                        .map(pedido -> entregaPedidoMapper.paraResponse(comanda, pedido)))
                .toList();
    }

    @Transactional(readOnly = true)
    public EntregaPedidoResponse buscar(UUID clienteId, UUID pedidoId) {
        Pedido pedido = pedidoDeEntrega(pedidoId);
        Comanda comanda = comandaDo(pedido);
        if (!clienteId.equals(comanda.getClienteId())) {
            throw new RecursoNaoEncontradoException(MENSAGEM_PEDIDO_NAO_ENCONTRADO);
        }
        return entregaPedidoMapper.paraResponse(comanda, pedido);
    }

    @Transactional
    public EntregaPedidoResponse marcarEntregue(UUID pedidoId, String observacaoDaEntrega, boolean pago) {
        Pedido pedido = pedidoDeEntrega(pedidoId);
        Comanda comanda = comandaDo(pedido);
        pedido.avancarPara(StatusPedido.ENTREGUE);
        avisoFila.statusMudou(pedido);
        // Pedido de R$ 0 (tudo com pontos, sem taxa) não fica em aberto.
        boolean nadaAPagar = comanda.getValorTotal().add(comanda.getTaxaEntrega()).signum() == 0;
        if (!pago && !nadaAPagar && pedido.getPagamentoConfirmadoEm() == null) {
            comanda.registrarPagamento(FormaPagamento.EM_ABERTO);
        } else {
            pontosService.creditar(comanda.getClienteId(), pedido);
        }
        comanda.fechar(comanda.getValorTotal().add(comanda.getTaxaEntrega()),
                juntarObservacoes(comanda.getObservacao(), observacaoDaEntrega));
        caixaRepository.findByStatus(StatusCaixa.ABERTO).map(Caixa::getId).ifPresent(comanda::vincularAoCaixa);
        mensageria.convertAndSend(PedidoService.TOPICO_ENTREGA_PEDIDO + pedido.getId(),
                new StatusEntregaResponse(pedido.getId(), pedido.getStatus()));
        return entregaPedidoMapper.paraResponse(comanda, pedido);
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
}
