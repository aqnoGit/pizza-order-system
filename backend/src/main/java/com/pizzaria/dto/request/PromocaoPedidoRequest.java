package com.pizzaria.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * Uma promoção pedida pelo cliente, e quantas vezes. escolhas: os sabores dos itens genéricos
 * (um produto por unidade do item), valendo para todas as vezes.
 */
public record PromocaoPedidoRequest(@NotNull UUID promocaoId, @Min(1) @Max(20) int quantidade,
        @Size(max = 10) List<@Valid Escolha> escolhas) {

    public PromocaoPedidoRequest(UUID promocaoId, int quantidade) {
        this(promocaoId, quantidade, List.of());
    }

    public List<Escolha> escolhasOuVazio() {
        return escolhas == null ? List.of() : escolhas;
    }

    /** posicao: qual item da promoção (começa em 0); produtoIds: um por unidade desse item. */
    public record Escolha(@Min(0) int posicao, @NotEmpty @Size(max = 20) List<@NotNull UUID> produtoIds) {
    }
}
