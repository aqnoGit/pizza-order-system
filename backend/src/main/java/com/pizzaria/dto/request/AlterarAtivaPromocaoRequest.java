package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;

public record AlterarAtivaPromocaoRequest(@NotNull Boolean ativa) {
}
