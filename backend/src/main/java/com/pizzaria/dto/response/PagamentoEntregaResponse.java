package com.pizzaria.dto.response;

public record PagamentoEntregaResponse(EntregaPedidoResponse pedido, String cliente, String telefone, boolean pago,
        String observacaoPagamento) {
}
