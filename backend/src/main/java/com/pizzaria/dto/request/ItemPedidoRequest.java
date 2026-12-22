package com.pizzaria.dto.request;

import com.pizzaria.entity.TamanhoPizza;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * {@code pontos = true}: o cliente troca este item (uma unidade) por pontos em vez de pagar.
 * {@code bordaPontos = true}: troca só a borda da pizza (uma unidade) por pontos.
 */
public record ItemPedidoRequest(@NotNull UUID produtoId, @Min(1) int quantidade,
        @Size(max = 255) String observacao, TamanhoPizza tamanho,
        @Size(max = 2) List<UUID> sabores, UUID bordaId, Boolean pontos, Boolean bordaPontos) {

    public ItemPedidoRequest(UUID produtoId, int quantidade, String observacao, TamanhoPizza tamanho,
            List<UUID> sabores, UUID bordaId, Boolean pontos) {
        this(produtoId, quantidade, observacao, tamanho, sabores, bordaId, pontos, null);
    }

    public ItemPedidoRequest(UUID produtoId, int quantidade, String observacao, TamanhoPizza tamanho,
            List<UUID> sabores, UUID bordaId) {
        this(produtoId, quantidade, observacao, tamanho, sabores, bordaId, null);
    }

    public boolean porPontos() {
        return Boolean.TRUE.equals(pontos);
    }

    public boolean bordaPorPontos() {
        return Boolean.TRUE.equals(bordaPontos);
    }
}
