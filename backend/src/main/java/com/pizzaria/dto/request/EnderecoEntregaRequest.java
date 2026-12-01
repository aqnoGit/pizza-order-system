package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EnderecoEntregaRequest(@NotBlank @Size(max = 120) String rua, @NotBlank @Size(max = 20) String numero,
        @NotBlank @Size(max = 80) String bairro, @Size(max = 120) String complemento) {

    public String paraTexto() {
        String base = rua + ", " + numero + " - " + bairro;
        return complemento == null || complemento.isBlank() ? base : base + " (" + complemento + ")";
    }
}
