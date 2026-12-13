package com.pizzaria.dto.request;

import com.pizzaria.entity.LocalFoto;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * Foto já recortada no navegador, como data URL (data:image/webp;base64,...).
 * Na abertura, também o tamanho e a altura da logo.
 */
public record FotoVitrineRequest(
        @NotNull LocalFoto local,
        @NotBlank String imagem,
        @Min(10) @Max(80) Integer logoLargura,
        @Min(0) @Max(90) Integer logoTopo) {
}
