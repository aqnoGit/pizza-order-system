package com.pizzaria.mapper;

import com.pizzaria.dto.response.ComandaDetalhesResponse;
import com.pizzaria.dto.response.ComandaResponse;
import com.pizzaria.dto.response.ItemComandaResponse;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.StatusPedido;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class ComandaMapper {

    public ComandaResponse paraResponse(Comanda comanda) {
        return new ComandaResponse(comanda.getId(), comanda.getMesaId(), comanda.getGarcomId(), comanda.getStatus(),
                comanda.getAbertaEm(), comanda.getFechadaEm(), comanda.getValorTotal(), comanda.getObservacao());
    }

    public ComandaDetalhesResponse paraDetalhes(Comanda comanda, List<ItemPedido> itens,
            Map<UUID, String> nomesDosProdutos) {
        return paraDetalhes(comanda, itens, nomesDosProdutos, Map.of(), Map.of());
    }

    /**
     * categoriasDosProdutos: categoria de cada produto (para "Pizza", "Calzone"...).
     * statusPorItem: status do pedido de cada item (chave por identidade do item).
     */
    public ComandaDetalhesResponse paraDetalhes(Comanda comanda, List<ItemPedido> itens,
            Map<UUID, String> nomesDosProdutos, Map<UUID, String> categoriasDosProdutos,
            Map<ItemPedido, StatusPedido> statusPorItem) {
        return new ComandaDetalhesResponse(comanda.getId(), comanda.getMesaId(), comanda.getGarcomId(),
                comanda.getStatus(), comanda.getAbertaEm(), comanda.getFechadaEm(), comanda.getValorTotal(),
                itens.stream().map(item -> paraItem(item, nomesDosProdutos, categoriasDosProdutos,
                        statusPorItem.get(item))).toList());
    }

    private ItemComandaResponse paraItem(ItemPedido item, Map<UUID, String> nomesDosProdutos,
            Map<UUID, String> categoriasDosProdutos, StatusPedido status) {
        UUID principal = item.getSaboresIds().isEmpty() ? item.getProdutoId() : item.getSaboresIds().get(0);
        String categoria = principal == null ? null : categoriasDosProdutos.get(principal);
        return new ItemComandaResponse(NomeDoItem.de(item, nomesDosProdutos), item.getQuantidade(),
                item.getPrecoUnitario(), item.subtotal(), status, categoria, item.getTamanho());
    }
}
