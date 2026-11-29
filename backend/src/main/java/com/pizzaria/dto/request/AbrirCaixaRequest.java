package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record AbrirCaixaRequest(@NotNull @PositiveOrZero BigDecimal fundoAbertura) {
}
