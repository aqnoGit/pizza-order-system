package com.pizzaria.dto.response;

import com.pizzaria.entity.FormaPagamento;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Pedido pronto para sair, como o admin vê na tela Entregas. {@code retirada}: o cliente busca na pizzaria.
 * Cada item traz a observação separada, para aparecer na linha de baixo.
 */
public record EntregasPedidoResponse(UUID id, String cliente, String telefone, String endereco,
        FormaPagamento pagamento, String observacao, List<ItemEntrega> pizzas, List<ItemEntrega> outros,
        BigDecimal total, boolean retirada, int pizzasMedias, int pizzasGrandes, boolean pago,
        BigDecimal trocoPara, String observacaoPagamento, LocalDateTime prontoEm, boolean cartaoNaEntrega) {

    public record ItemEntrega(String descricao, String observacao, boolean bebida) {
    }
}
