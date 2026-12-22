package com.pizzaria.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ProdutoResponse(
        UUID id,
        String nome,
        String descricao,
        BigDecimal preco,
        BigDecimal precoMedia,
        BigDecimal precoGrande,
        String categoria,
        boolean disponivel,
        OffsetDateTime criadoEm,
        boolean cardapioDePontos,
        /* Valor em pontos (null fora do cardápio de pontos). */
        Integer pontos,
        Integer pontosMedia,
        Integer pontosGrande,
        /* Na pizza grande por pontos, quanto ainda se paga em dinheiro. */
        BigDecimal dinheiroGrande) {
}
