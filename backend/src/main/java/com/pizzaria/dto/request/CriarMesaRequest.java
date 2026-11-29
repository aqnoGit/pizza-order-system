package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CriarMesaRequest(@NotNull @Positive Integer numero) {
}
