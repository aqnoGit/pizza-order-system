package com.pizzaria.mapper;

import com.pizzaria.entity.ItemPedido;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

final class NomeDoItem {

    private static final String SEPARADOR_SABORES = " / ";

    private NomeDoItem() {
    }

    static String de(ItemPedido item, Map<UUID, String> nomesDosProdutos) {
        if (item.getSaboresIds().isEmpty()) {
            return nomesDosProdutos.get(item.getProdutoId());
        }
        String sabores = item.getSaboresIds().stream().map(nomesDosProdutos::get)
                .collect(Collectors.joining(SEPARADOR_SABORES));
        if (item.getBordaId() == null) {
            return sabores;
        }
        return sabores + " (borda " + nomesDosProdutos.get(item.getBordaId()) + ")";
    }
}
