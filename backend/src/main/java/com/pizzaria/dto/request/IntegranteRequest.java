package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record IntegranteRequest(
        @NotBlank @Size(max = 120) String nome,
        @NotBlank @Size(max = 60) String usuario,
        @Size(min = 6, max = 100) String senha,
        @NotBlank @Pattern(regexp = "GARCOM|COZINHA|DELIVERY|ADMIN") String perfil) {
}
