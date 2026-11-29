package com.pizzaria.dto.response;

import com.pizzaria.entity.StatusPedido;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record PedidoHistoricoResponse(UUID id, LocalDateTime registradoEm, Integer numeroMesa, StatusPedido status,
        BigDecimal valorTotal, String descricao) {
}
