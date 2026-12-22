package com.pizzaria.entity;

public enum TipoMovimentoPontos {
    /** Pontos que o pedido rendeu ao ser entregue e pago. */
    GANHO,
    /** Pontos usados para trocar itens do pedido. */
    RESGATE,
    /** Pontos do resgate devolvidos porque o pedido foi cancelado. */
    ESTORNO
}
