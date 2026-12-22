package com.pizzaria.service;

import com.pizzaria.dto.request.ItemPedidoRequest;
import com.pizzaria.dto.response.PontosResponse;
import com.pizzaria.entity.CarteiraDePontos;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.NivelCliente;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.PontosMovimento;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.TipoMovimentoPontos;
import com.pizzaria.entity.ValorEmPontos;
import com.pizzaria.exception.ProdutoInvalidoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.repository.PedidoRepository;
import com.pizzaria.repository.PontosMovimentoRepository;
import com.pizzaria.repository.ProdutoRepository;
import com.pizzaria.repository.UsuarioRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Programa de pontos do delivery: 1 ponto por real pago (sem promoção nem taxa), creditado quando o pedido é
 * entregue e pago. Só os produtos do cardápio de pontos podem ser trocados, cada um pelo valor do seu preço
 * em pontos ({@link ValorEmPontos}); cada item é pago todo em dinheiro ou todo em pontos, e a borda pode ser
 * trocada sozinha numa pizza paga.
 */
@Service
@RequiredArgsConstructor
public class PontosService {

    public static final String MENSAGEM_ITEM_SEM_TROCA = "Este item nao pode ser trocado por pontos";
    public static final String MENSAGEM_PONTOS_INSUFICIENTES = "Pontos insuficientes";
    public static final String MENSAGEM_CLIENTE_NAO_ENCONTRADO = "Cliente nao encontrado";

    private final PontosMovimentoRepository movimentoRepository;
    private final ProdutoRepository produtoRepository;
    private final PedidoRepository pedidoRepository;
    private final UsuarioRepository usuarioRepository;

    @Transactional(readOnly = true)
    public PontosResponse consultar(UUID clienteId) {
        CarteiraDePontos.Saldo saldo = saldo(clienteId);
        long pedidos = pedidosNaJanela(clienteId, null);
        NivelCliente nivel = NivelCliente.dePedidos(pedidos);
        NivelCliente proximo = nivel.proximo();
        List<PontosResponse.Faixa> faixas = java.util.Arrays.stream(NivelCliente.values())
                .map(faixa -> new PontosResponse.Faixa(faixa.getNome(), faixa.getPedidosMinimos(), faixa.getPontosPorReal()))
                .toList();
        return new PontosResponse(saldo.pontos(), saldo.venceEm(), saldo.pontosVencendo(),
                new PontosResponse.Nivel(nivel.getNome(), nivel.getPontosPorReal(), pedidos,
                        NivelCliente.MESES_DA_JANELA, proximo == null ? null : proximo.getNome(),
                        proximo == null ? null : proximo.getPedidosMinimos(), faixas));
    }

    /** Marca como trocados por pontos os itens que o cliente pediu assim (mesma ordem da requisição). */
    public void aplicarTrocas(List<ItemPedidoRequest> pedidos, List<ItemPedido> itens) {
        for (int indice = 0; indice < pedidos.size(); indice++) {
            ItemPedidoRequest pedido = pedidos.get(indice);
            ItemPedido item = itens.get(indice);
            if (pedido.porPontos()) {
                item.trocarPorPontos(custoEmPontos(item), ValorEmPontos.dinheiroDa(item.getTamanho()));
            } else if (pedido.bordaPorPontos()) {
                if (item.getBordaId() == null) {
                    throw new ProdutoInvalidoException(ItemPedido.MENSAGEM_ITEM_SEM_BORDA);
                }
                BigDecimal precoDaBorda = produtoDoCardapio(item.getBordaId()).precoPara(null);
                item.trocarBordaPorPontos(precoDaBorda, ValorEmPontos.de(precoDaBorda));
            }
        }
    }

    /** Desconta os pontos dos itens trocados; recusa o pedido se o saldo não cobre. */
    public void resgatar(UUID clienteId, Pedido pedido) {
        int pontos = pedido.pontosUsados();
        if (pontos == 0) {
            return;
        }
        usuarioRepository.travarPorId(clienteId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_CLIENTE_NAO_ENCONTRADO));
        if (saldo(clienteId).pontos() < pontos) {
            throw new ProdutoInvalidoException(MENSAGEM_PONTOS_INSUFICIENTES);
        }
        movimentoRepository.save(PontosMovimento.novo(clienteId, pedido.getId(), TipoMovimentoPontos.RESGATE, pontos));
    }

    /** Pedido entregue e pago: credita o que ele rendeu (uma vez só). */
    public void creditar(UUID clienteId, Pedido pedido) {
        int pontos = pontosQueRende(clienteId, pedido);
        if (clienteId == null || pontos == 0
                || movimentoRepository.existsByPedidoIdAndTipo(pedido.getId(), TipoMovimentoPontos.GANHO)) {
            return;
        }
        movimentoRepository.save(PontosMovimento.novo(clienteId, pedido.getId(), TipoMovimentoPontos.GANHO, pontos));
    }

    /** Pedido cancelado: devolve os pontos do resgate, se houve. */
    public void estornar(UUID clienteId, Pedido pedido) {
        if (clienteId == null || movimentoRepository.existsByPedidoIdAndTipo(pedido.getId(), TipoMovimentoPontos.ESTORNO)) {
            return;
        }
        movimentoRepository.findByPedidoIdAndTipo(pedido.getId(), TipoMovimentoPontos.RESGATE)
                .ifPresent(resgate -> movimentoRepository.save(PontosMovimento.novo(clienteId, pedido.getId(),
                        TipoMovimentoPontos.ESTORNO, resgate.getPontos())));
    }

    /** Pontos que o pedido rende pelo nível do cliente agora (os outros pedidos entregues nos últimos meses). */
    @Transactional(readOnly = true)
    public int pontosQueRende(UUID clienteId, Pedido pedido) {
        NivelCliente nivel = clienteId == null ? NivelCliente.BRONZE
                : NivelCliente.dePedidos(pedidosNaJanela(clienteId, pedido.getId()));
        return pedido.pontosQueRende(nivel.getPontosPorReal());
    }

    private long pedidosNaJanela(UUID clienteId, UUID exceto) {
        return pedidoRepository.contarEntreguesDoCliente(clienteId,
                LocalDateTime.now().minusMonths(NivelCliente.MESES_DA_JANELA),
                exceto == null ? new UUID(0, 0) : exceto);
    }

    /** Pontos que o pedido rendeu, ou null se ainda não rendeu (não entregue, não pago ou sem valor). */
    @Transactional(readOnly = true)
    public Integer pontosGanhos(UUID pedidoId) {
        return movimentoRepository.findByPedidoIdAndTipo(pedidoId, TipoMovimentoPontos.GANHO)
                .map(PontosMovimento::getPontos)
                .orElse(null);
    }

    private CarteiraDePontos.Saldo saldo(UUID clienteId) {
        return CarteiraDePontos.saldo(movimentoRepository.findByClienteIdOrderByCriadoEmAsc(clienteId),
                LocalDateTime.now());
    }

    /**
     * Pontos do item inteiro: a pizza vale o sabor mais caro (como no preço), mais a borda se tiver; na grande,
     * a parte em dinheiro sai dos pontos.
     */
    private int custoEmPontos(ItemPedido item) {
        if (item.getTamanho() == null) {
            return ValorEmPontos.de(produtoDoCardapio(item.getProdutoId()).precoPara(null));
        }
        int pizza = item.getSaboresIds().stream()
                .mapToInt(saborId -> ValorEmPontos.daPizza(produtoDoCardapio(saborId).precoPara(item.getTamanho()),
                        item.getTamanho()))
                .max()
                .orElseThrow(() -> new ProdutoInvalidoException(MENSAGEM_ITEM_SEM_TROCA));
        return item.getBordaId() == null ? pizza
                : pizza + ValorEmPontos.de(produtoDoCardapio(item.getBordaId()).precoPara(null));
    }

    private Produto produtoDoCardapio(UUID produtoId) {
        return produtoRepository.findById(produtoId)
                .filter(Produto::isCardapioDePontos)
                .orElseThrow(() -> new ProdutoInvalidoException(MENSAGEM_ITEM_SEM_TROCA));
    }
}
