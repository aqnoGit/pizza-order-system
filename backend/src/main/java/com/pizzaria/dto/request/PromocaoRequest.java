package com.pizzaria.dto.request;

import com.pizzaria.entity.TamanhoPizza;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record PromocaoRequest(
        @NotBlank @Size(max = 80) String nome,
        @Size(max = 255) String descricao,
        @NotNull @Positive @Digits(integer = 8, fraction = 2) BigDecimal preco,
        @NotEmpty @Size(max = 10) List<@Valid Item> itens) {

    /** Um produto certo (produtoId) ou uma categoria com o sabor à escolha do cliente (categoria). */
    public record Item(UUID produtoId, @Size(max = 40) String categoria, TamanhoPizza tamanho,
            @Min(1) @Max(20) int quantidade) {

        @AssertTrue(message = "Informe o produto ou a categoria do item")
        public boolean isProdutoOuCategoria() {
            return (produtoId == null) != (categoria == null || categoria.isBlank());
        }
    }
}
