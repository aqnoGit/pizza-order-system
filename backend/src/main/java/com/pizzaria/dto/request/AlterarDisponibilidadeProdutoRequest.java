package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;

public record AlterarDisponibilidadeProdutoRequest(@NotNull Boolean disponivel) {
}
