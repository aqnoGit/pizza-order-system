package com.pizzaria.entity;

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
@Table(name = "entradas_caixa")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EntradaCaixa {

    @Id
    private UUID id;

    @Column(name = "caixa_id", nullable = false)
    private UUID caixaId;

    @Column(nullable = false)
    private BigDecimal valor;

    @Enumerated(EnumType.STRING)
    @Column(name = "forma_pagamento", nullable = false, length = 20)
    private FormaPagamento formaPagamento;

    @Column(nullable = false, length = 200)
    private String descricao;

    @Column(name = "registrada_em", nullable = false)
    private LocalDateTime registradaEm;

    private EntradaCaixa(UUID id, UUID caixaId, BigDecimal valor, FormaPagamento formaPagamento, String descricao) {
        this.id = id;
        this.caixaId = caixaId;
        this.valor = valor;
        this.formaPagamento = formaPagamento;
        this.descricao = descricao;
        this.registradaEm = LocalDateTime.now();
    }

    public static EntradaCaixa registrar(UUID caixaId, BigDecimal valor, FormaPagamento formaPagamento,
            String descricao) {
        return new EntradaCaixa(UUID.randomUUID(), caixaId, valor, formaPagamento, descricao);
    }
}
