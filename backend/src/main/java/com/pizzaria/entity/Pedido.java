package com.pizzaria.entity;

import com.pizzaria.exception.ConflitoException;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "pedidos")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Pedido {

    public static final String MENSAGEM_TRANSICAO_INVALIDA = "Transicao de status invalida: de ";

    public static final String MENSAGEM_SEM_PAGAMENTO_PENDENTE = "Pedido nao esta aguardando pagamento";

    public static final String MENSAGEM_PAGAMENTO_NAO_CONFIRMADO = "Pagamento do pedido ainda nao foi confirmado";

    @Id
    private UUID id;

    @Column(name = "comanda_id")
    private UUID comandaId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrigemPedido origem;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusPedido status;

    @Column(name = "registrado_em", nullable = false)
    private LocalDateTime registradoEm;

    @Column(name = "inicio_preparo")
    private LocalDateTime inicioPreparo;

    @Column(name = "finalizado_em")
    private LocalDateTime finalizadoEm;

    @Column(name = "entregue_em")
    private LocalDateTime entregueEm;

    @Column(name = "cancelado_em")
    private LocalDateTime canceladoEm;

    @Column(name = "pagamento_confirmado_em")
    private LocalDateTime pagamentoConfirmadoEm;

    @Column(name = "confirmacao_enviada_em")
    private LocalDateTime confirmacaoEnviadaEm;

    @Column(name = "observacao_pagamento", length = 200)
    private String observacaoPagamento;

    @Column(name = "valor_total", nullable = false)
    private BigDecimal valorTotal;

    @OneToMany(cascade = CascadeType.ALL)
    @JoinColumn(name = "pedido_id", nullable = false)
    private List<ItemPedido> itens = new ArrayList<>();

    private Pedido(UUID id, UUID comandaId, OrigemPedido origem, List<ItemPedido> itens) {
        this.id = id;
        this.comandaId = comandaId;
        this.origem = origem;
        this.status = StatusPedido.REGISTRADO;
        this.registradoEm = LocalDateTime.now();
        this.itens = new ArrayList<>(itens);
        this.valorTotal = itens.stream().map(ItemPedido::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public static Pedido presencial(UUID comandaId, List<ItemPedido> itens) {
        return new Pedido(UUID.randomUUID(), comandaId, OrigemPedido.PRESENCIAL, itens);
    }

    public static Pedido entrega(UUID comandaId, List<ItemPedido> itens) {
        return new Pedido(UUID.randomUUID(), comandaId, OrigemPedido.ENTREGA, itens);
    }

    public static Pedido entregaAguardandoPagamento(UUID comandaId, List<ItemPedido> itens) {
        Pedido pedido = entrega(comandaId, itens);
        pedido.status = StatusPedido.AGUARDANDO_PAGAMENTO;
        return pedido;
    }

    /**
     * Pontos pelo que foi pago em dinheiro nos itens do cardápio, com os pontos por real do nível do cliente;
     * a fração é descartada. Promoção não conta, e o que foi pago com pontos não volta a virar pontos: o item
     * trocado só conta pela parte em dinheiro (a da pizza grande), e a borda trocada já saiu do preço.
     */
    public int pontosQueRende(BigDecimal pontosPorReal) {
        return itens.stream()
                .filter(item -> item.getPromocaoId() == null)
                .map(ItemPedido::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .multiply(pontosPorReal)
                .setScale(0, RoundingMode.DOWN)
                .intValue();
    }

    /** Soma dos pontos usados nos itens (e bordas) trocados por pontos. */
    public int pontosUsados() {
        return itens.stream().mapToInt(ItemPedido::pontosUsados).sum();
    }

    public boolean aguardaPagamento() {
        return status == StatusPedido.AGUARDANDO_PAGAMENTO;
    }

    public LocalDateTime liberadoParaCozinhaEm() {
        return pagamentoConfirmadoEm == null ? registradoEm : pagamentoConfirmadoEm;
    }

    public void confirmarPagamento(String observacao) {
        if (!aguardaPagamento()) {
            throw new ConflitoException(MENSAGEM_SEM_PAGAMENTO_PENDENTE);
        }
        this.status = StatusPedido.REGISTRADO;
        this.pagamentoConfirmadoEm = LocalDateTime.now();
        this.observacaoPagamento = observacao == null || observacao.isBlank() ? null : observacao.trim();
    }

    public void cancelar() {
        if (!aguardaPagamento()) {
            throw new ConflitoException(MENSAGEM_SEM_PAGAMENTO_PENDENTE);
        }
        this.status = StatusPedido.CANCELADO;
        this.canceladoEm = LocalDateTime.now();
    }

    public void registrarConfirmacaoEnviada() {
        if (pagamentoConfirmadoEm == null) {
            throw new ConflitoException(MENSAGEM_PAGAMENTO_NAO_CONFIRMADO);
        }
        this.confirmacaoEnviadaEm = LocalDateTime.now();
    }

    public void avancarPara(StatusPedido novoStatus) {
        if (!status.permiteAvancarPara(novoStatus)) {
            throw new ConflitoException(MENSAGEM_TRANSICAO_INVALIDA + status + " para " + novoStatus);
        }
        this.status = novoStatus;
        if (novoStatus == StatusPedido.EM_PREPARO) {
            this.inicioPreparo = LocalDateTime.now();
        }
        if (novoStatus == StatusPedido.PRONTO) {
            this.finalizadoEm = LocalDateTime.now();
        }
        if (novoStatus == StatusPedido.ENTREGUE) {
            this.entregueEm = LocalDateTime.now();
        }
    }
}
