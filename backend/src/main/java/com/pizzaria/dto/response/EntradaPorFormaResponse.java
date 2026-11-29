package com.pizzaria.dto.response;

import com.pizzaria.entity.FormaPagamento;
import java.math.BigDecimal;

public record EntradaPorFormaResponse(FormaPagamento formaPagamento, BigDecimal valor) {
}
