package com.pizzaria.entity;

import java.math.BigDecimal;

/**
 * Nível do cliente no programa de pontos, pelos pedidos entregues nos últimos {@value #MESES_DA_JANELA} meses.
 * Quanto mais alto, mais pontos cada real rende.
 */
public enum NivelCliente {

    BRONZE("Bronze", 0, new BigDecimal("1.00")),
    PRATA("Prata", 3, new BigDecimal("1.25")),
    OURO("Ouro", 9, new BigDecimal("1.50"));

    public static final int MESES_DA_JANELA = 3;

    private final String nome;
    private final int pedidosMinimos;
    private final BigDecimal pontosPorReal;

    NivelCliente(String nome, int pedidosMinimos, BigDecimal pontosPorReal) {
        this.nome = nome;
        this.pedidosMinimos = pedidosMinimos;
        this.pontosPorReal = pontosPorReal;
    }

    public static NivelCliente dePedidos(long pedidos) {
        NivelCliente nivel = BRONZE;
        for (NivelCliente candidato : values()) {
            if (pedidos >= candidato.pedidosMinimos) {
                nivel = candidato;
            }
        }
        return nivel;
    }

    /** O nível seguinte, ou null se este é o mais alto. */
    public NivelCliente proximo() {
        return ordinal() + 1 < values().length ? values()[ordinal() + 1] : null;
    }

    public String getNome() {
        return nome;
    }

    public int getPedidosMinimos() {
        return pedidosMinimos;
    }

    public BigDecimal getPontosPorReal() {
        return pontosPorReal;
    }
}
