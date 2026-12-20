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
        OffsetDateTime criadoEm) {
}
