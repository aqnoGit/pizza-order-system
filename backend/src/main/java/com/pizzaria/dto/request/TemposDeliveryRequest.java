package com.pizzaria.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record TemposDeliveryRequest(
        @NotNull @Min(1) @Max(300) Integer entregaMin,
        @NotNull @Min(1) @Max(300) Integer retiradaMin) {
}
