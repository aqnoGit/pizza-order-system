package com.pizzaria.dto.response;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Promoção com os itens já descritos. precoNormal é a soma dos preços do cardápio (item genérico conta
 * pelo sabor mais barato). disponivel é falso se algum item saiu do cardápio.
 */
public record PromocaoResponse(UUID id, String nome, String descricao, BigDecimal preco, BigDecimal precoNormal,
        boolean ativa, boolean disponivel, List<Item> itens) {

    /** generico: o cliente escolhe o sabor dentro da categoria (produtoId e nome vêm nulos). */
    public record Item(UUID produtoId, String nome, String categoria, String tamanho, int quantidade,
            BigDecimal precoUnitario, boolean generico) {
    }
}
