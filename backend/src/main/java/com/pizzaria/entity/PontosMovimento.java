package com.pizzaria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Um movimento na conta de pontos do cliente do delivery (sempre ligado a um pedido). */
@Entity
@Table(name = "pontos_movimentos")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PontosMovimento {

    @Id
    private UUID id;

    @Column(name = "cliente_id", nullable = false)
    private UUID clienteId;

    @Column(name = "pedido_id", nullable = false)
    private UUID pedidoId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TipoMovimentoPontos tipo;

    /** Sempre positivo: o tipo diz se entra ou sai. */
    @Column(nullable = false)
    private int pontos;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;

    public PontosMovimento(UUID clienteId, UUID pedidoId, TipoMovimentoPontos tipo, int pontos,
            LocalDateTime criadoEm) {
        this.id = UUID.randomUUID();
        this.clienteId = clienteId;
        this.pedidoId = pedidoId;
        this.tipo = tipo;
        this.pontos = pontos;
        this.criadoEm = criadoEm;
    }

    public static PontosMovimento novo(UUID clienteId, UUID pedidoId, TipoMovimentoPontos tipo, int pontos) {
        return new PontosMovimento(clienteId, pedidoId, tipo, pontos, LocalDateTime.now());
    }
}
