package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record FecharCaixaRequest(
        @NotNull @PositiveOrZero BigDecimal valorContado,
        @Size(max = 500) String observacao) {
}
