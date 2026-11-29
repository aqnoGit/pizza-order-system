package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;

public record AlterarAtivaMesaRequest(@NotNull Boolean ativa) {
}
