package com.pizzaria.mapper;

import com.pizzaria.dto.response.ItemFilaResponse;
import com.pizzaria.dto.response.PedidoFilaResponse;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.Pedido;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class PedidoFilaMapper {

    public PedidoFilaResponse paraResponse(Pedido pedido, Integer numeroMesa, Map<UUID, String> nomesDosProdutos) {
        return paraResponse(pedido, numeroMesa, nomesDosProdutos, false);
    }

    public PedidoFilaResponse paraResponse(Pedido pedido, Integer numeroMesa, Map<UUID, String> nomesDosProdutos,
            boolean prioritario) {
        return paraResponse(pedido, numeroMesa, nomesDosProdutos, Map.of(), prioritario);
    }

    public PedidoFilaResponse paraResponse(Pedido pedido, Integer numeroMesa, Map<UUID, String> nomesDosProdutos,
            Map<UUID, String> categoriasDosProdutos, boolean prioritario) {
        return paraResponse(pedido, numeroMesa, nomesDosProdutos, categoriasDosProdutos, prioritario, false);
    }

    public PedidoFilaResponse paraResponse(Pedido pedido, Integer numeroMesa, Map<UUID, String> nomesDosProdutos,
            Map<UUID, String> categoriasDosProdutos, boolean prioritario, boolean retirada) {
        return new PedidoFilaResponse(pedido.getId(), pedido.getOrigem(), numeroMesa, pedido.liberadoParaCozinhaEm(),
                pedido.getStatus(), pedido.getInicioPreparo(),
                pedido.getItens().stream()
                        .map(item -> paraItemResponse(item, nomesDosProdutos, categoriasDosProdutos)).toList(),
                prioritario, retirada);
    }

    private ItemFilaResponse paraItemResponse(ItemPedido item, Map<UUID, String> nomesDosProdutos,
            Map<UUID, String> categoriasDosProdutos) {
        List<String> sabores = item.getSaboresIds().stream().map(nomesDosProdutos::get).toList();
        String nome = sabores.isEmpty()
                ? nomesDosProdutos.get(item.getProdutoId())
                : String.join(" / ", sabores);
        String borda = item.getBordaId() == null ? null : nomesDosProdutos.get(item.getBordaId());
        return new ItemFilaResponse(item.getProdutoId(), nome, item.getQuantidade(), item.getObservacao(),
                item.getTamanho(), sabores, borda, categoriasDosProdutos.get(item.getProdutoId()));
    }
}
