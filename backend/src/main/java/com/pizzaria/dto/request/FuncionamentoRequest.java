package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;

public record FuncionamentoRequest(@NotNull Boolean aberta) {
}
