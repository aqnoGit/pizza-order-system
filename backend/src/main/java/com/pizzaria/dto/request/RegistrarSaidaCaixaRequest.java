package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record RegistrarSaidaCaixaRequest(
        @NotNull @Positive BigDecimal valor,
        @NotBlank @Size(max = 200) String motivo) {
}
