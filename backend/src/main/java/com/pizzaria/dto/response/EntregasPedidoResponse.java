package com.pizzaria.dto.response;

import com.pizzaria.entity.FormaPagamento;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record EntregasPedidoResponse(UUID id, String cliente, String telefone, String endereco,
        FormaPagamento pagamento, String observacao, List<String> pizzas, List<String> outros, BigDecimal total) {
}
