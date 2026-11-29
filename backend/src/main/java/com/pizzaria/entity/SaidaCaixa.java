package com.pizzaria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "saidas_caixa")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SaidaCaixa {

    @Id
    private UUID id;

    @Column(name = "caixa_id", nullable = false)
    private UUID caixaId;

    @Column(nullable = false)
    private BigDecimal valor;

    @Column(nullable = false, length = 200)
    private String motivo;

    @Column(name = "registrada_em", nullable = false)
    private LocalDateTime registradaEm;

    private SaidaCaixa(UUID id, UUID caixaId, BigDecimal valor, String motivo) {
        this.id = id;
        this.caixaId = caixaId;
        this.valor = valor;
        this.motivo = motivo;
        this.registradaEm = LocalDateTime.now();
    }

    public static SaidaCaixa registrar(UUID caixaId, BigDecimal valor, String motivo) {
        return new SaidaCaixa(UUID.randomUUID(), caixaId, valor, motivo);
    }
}
