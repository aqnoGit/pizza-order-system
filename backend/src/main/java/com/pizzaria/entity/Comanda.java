package com.pizzaria.entity;

import com.pizzaria.exception.ComandaFechadaException;
import com.pizzaria.exception.ObservacaoInvalidaException;
import com.pizzaria.exception.TrocoInvalidoException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "comandas")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Comanda {

    public static final String MENSAGEM_COMANDA_FECHADA = "Comanda fechada nao aceita novos itens";

    public static final String MENSAGEM_TROCO_SOMENTE_DINHEIRO = "Troco so pode ser pedido no pagamento em dinheiro";

    public static final String MENSAGEM_TROCO_MENOR_QUE_TOTAL = "O valor para troco deve ser maior que o total do pedido";

    public static final int TAMANHO_MAXIMO_OBSERVACAO = 500;

    public static final String MENSAGEM_OBSERVACAO_MUITO_LONGA = "Observacao deve ter no maximo 500 caracteres";

    @Id
    private UUID id;

    @Column(name = "mesa_id")
    private UUID mesaId;

    @Column(name = "garcom_id")
    private UUID garcomId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusComanda status;

    @Column(name = "aberta_em", nullable = false)
    private LocalDateTime abertaEm;

    @Column(name = "fechada_em")
    private LocalDateTime fechadaEm;

    @Column(name = "valor_total", nullable = false)
    private BigDecimal valorTotal;

    @Column(length = TAMANHO_MAXIMO_OBSERVACAO)
    private String observacao;

    @Enumerated(EnumType.STRING)
    @Column(name = "forma_pagamento")
    private FormaPagamento formaPagamento;

    @Column(name = "caixa_id")
    private UUID caixaId;

    @Column(name = "cliente_id")
    private UUID clienteId;

    @Column(length = 500)
    private String endereco;

    @Column(name = "taxa_entrega", nullable = false)
    private BigDecimal taxaEntrega = BigDecimal.ZERO;

    @Column(name = "troco_para")
    private BigDecimal trocoPara;

    /** Cartão passado na maquininha na entrega/retirada, em vez de pago antes pelo link. */
    @Column(name = "cartao_na_entrega", nullable = false)
    private boolean cartaoNaEntrega;

    public Comanda(UUID id, UUID mesaId, UUID garcomId, StatusComanda status, LocalDateTime abertaEm,
            LocalDateTime fechadaEm, BigDecimal valorTotal, String observacao) {
        this.id = id;
        this.mesaId = mesaId;
        this.garcomId = garcomId;
        this.status = status;
        this.abertaEm = abertaEm;
        this.fechadaEm = fechadaEm;
        this.valorTotal = valorTotal;
        this.observacao = observacao;
    }

    public static Comanda abrir(UUID mesaId, UUID garcomId) {
        return new Comanda(UUID.randomUUID(), mesaId, garcomId, StatusComanda.ABERTA, LocalDateTime.now(), null,
                BigDecimal.ZERO, null);
    }

    public static Comanda entrega(UUID clienteId, String endereco, BigDecimal taxaEntrega,
            FormaPagamento formaPagamento, String observacao) {
        Comanda comanda = new Comanda(UUID.randomUUID(), null, null, StatusComanda.ABERTA, LocalDateTime.now(), null,
                BigDecimal.ZERO, observacao);
        comanda.clienteId = clienteId;
        comanda.endereco = endereco;
        comanda.taxaEntrega = taxaEntrega;
        comanda.formaPagamento = formaPagamento;
        return comanda;
    }

    public void levarTrocoPara(BigDecimal valor) {
        if (formaPagamento != FormaPagamento.DINHEIRO) {
            throw new TrocoInvalidoException(MENSAGEM_TROCO_SOMENTE_DINHEIRO);
        }
        if (valor.compareTo(valorTotal.add(taxaEntrega)) <= 0) {
            throw new TrocoInvalidoException(MENSAGEM_TROCO_MENOR_QUE_TOTAL);
        }
        this.trocoPara = valor;
    }

    public void cobrarCartaoNaEntrega() {
        if (formaPagamento != FormaPagamento.CARTAO) {
            throw new IllegalStateException("Maquininha so vale para pagamento com cartao");
        }
        this.cartaoNaEntrega = true;
    }

    public boolean ehEntrega() {
        return clienteId != null;
    }

    public boolean estaFechada() {
        return status == StatusComanda.FECHADA;
    }

    public void exigirAberta() {
        if (estaFechada()) {
            throw new ComandaFechadaException(MENSAGEM_COMANDA_FECHADA);
        }
    }

    public void somarAoTotal(BigDecimal valor) {
        this.valorTotal = this.valorTotal.add(valor);
    }

    public void registrarPagamento(FormaPagamento formaPagamento) {
        this.formaPagamento = formaPagamento;
    }

    public void vincularAoCaixa(UUID caixaId) {
        this.caixaId = caixaId;
    }

    public void fechar(BigDecimal valorTotal, String observacao) {
        if (observacao != null && observacao.length() > TAMANHO_MAXIMO_OBSERVACAO) {
            throw new ObservacaoInvalidaException(MENSAGEM_OBSERVACAO_MUITO_LONGA);
        }
        this.observacao = observacao;
        this.valorTotal = valorTotal;
        this.status = StatusComanda.FECHADA;
        this.fechadaEm = LocalDateTime.now();
    }
}
