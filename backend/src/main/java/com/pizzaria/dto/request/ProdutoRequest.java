package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ProdutoRequest(
        @NotBlank @Size(max = 100) String nome,
        @Size(max = 255) String descricao,
        @NotBlank @Pattern(regexp = "Pizza salgada|Pizza doce|Calzone|Bebidas|Bordas Recheadas|Outros") String categoria,
        @PositiveOrZero BigDecimal preco,
        @PositiveOrZero BigDecimal precoMedia,
        @PositiveOrZero BigDecimal precoGrande,
        @NotNull Boolean disponivel,
        Boolean cardapioDePontos) {

    public ProdutoRequest(String nome, String descricao, String categoria, BigDecimal preco, BigDecimal precoMedia,
            BigDecimal precoGrande, Boolean disponivel) {
        this(nome, descricao, categoria, preco, precoMedia, precoGrande, disponivel, null);
    }
}
