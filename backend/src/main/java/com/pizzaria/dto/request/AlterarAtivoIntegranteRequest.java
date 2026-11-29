package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;

public record AlterarAtivoIntegranteRequest(@NotNull Boolean ativo) {
}
