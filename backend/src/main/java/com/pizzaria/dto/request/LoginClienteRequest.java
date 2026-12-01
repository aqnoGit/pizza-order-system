package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotBlank;

public record LoginClienteRequest(@NotBlank String telefone, String senha) {
}
