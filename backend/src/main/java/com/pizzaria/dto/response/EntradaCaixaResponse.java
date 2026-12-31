package com.pizzaria.dto.response;

import com.pizzaria.entity.FormaPagamento;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/** Uma entrada do turno: comanda fechada (mesa, delivery, retirada) ou lançamento manual no caixa. */
public record EntradaCaixaResponse(UUID id, BigDecimal valor, FormaPagamento formaPagamento, String descricao,
        LocalDateTime registradaEm, boolean manual) {
}
