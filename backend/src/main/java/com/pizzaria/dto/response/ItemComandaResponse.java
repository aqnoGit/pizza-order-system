package com.pizzaria.dto.response;

import com.pizzaria.entity.StatusPedido;
import com.pizzaria.entity.TamanhoPizza;
import java.math.BigDecimal;

/**
 * status: situação do pedido a que o item pertence (na cozinha, pronto, entregue...).
 * categoria e tamanho: para mostrar "Pizza G", "Calzone" etc. (na pizza, a categoria do primeiro sabor).
 */
public record ItemComandaResponse(String nome, int quantidade, BigDecimal precoUnitario, BigDecimal subtotal,
        StatusPedido status, String categoria, TamanhoPizza tamanho) {
}
