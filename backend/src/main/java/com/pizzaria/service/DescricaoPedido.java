package com.pizzaria.service;

import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.TamanhoPizza;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

final class DescricaoPedido {

    private DescricaoPedido() {
    }

    static String descrever(Pedido pedido, Map<UUID, String> nomesDosProdutos) {
        return pedido.getItens().stream()
                .map(item -> descreverItem(item, nomesDosProdutos))
                .collect(Collectors.joining(", "));
    }

    private static String descreverItem(ItemPedido item, Map<UUID, String> nomesDosProdutos) {
        if (item.getSaboresIds().isEmpty()) {
            return item.getQuantidade() + "× " + nomesDosProdutos.get(item.getProdutoId());
        }
        String sabores = item.getSaboresIds().stream().map(nomesDosProdutos::get)
                .collect(Collectors.joining(" + "));
        String tamanho = item.getTamanho() == TamanhoPizza.GRANDE ? "G" : "M";
        return item.getQuantidade() + "× Pizza " + tamanho + " " + sabores;
    }
}
