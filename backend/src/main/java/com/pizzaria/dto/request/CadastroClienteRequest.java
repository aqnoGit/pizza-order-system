package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CadastroClienteRequest(@NotBlank @Size(max = 120) String nome,
        @NotBlank @Size(max = 20) String telefone) {
}
