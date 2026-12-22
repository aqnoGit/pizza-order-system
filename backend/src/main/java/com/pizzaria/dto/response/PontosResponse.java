package com.pizzaria.dto.response;

import java.time.LocalDateTime;
import java.util.List;

import java.math.BigDecimal;

/** Saldo de pontos do cliente, quando vence e o nível (o valor de cada troca vem no cardápio de produtos). */
/** {@code venceEm}: quando vencem os pontos mais antigos; {@code pontosVencendo}: quantos vencem nessa data. */
public record PontosResponse(int saldo, LocalDateTime venceEm, int pontosVencendo, Nivel nivel) {

    /**
     * Nível atual, quantos pedidos entraram na conta (últimos {@code meses} meses) e o próximo nível
     * (null no mais alto).
     */
    public record Nivel(String nome, BigDecimal pontosPorReal, long pedidos, int meses, String proximo,
            Integer pedidosDoProximo, List<Faixa> faixas) {
    }

    public record Faixa(String nome, int pedidos, BigDecimal pontosPorReal) {
    }
}
