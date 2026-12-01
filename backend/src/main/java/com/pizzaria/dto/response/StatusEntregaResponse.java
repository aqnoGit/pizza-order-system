package com.pizzaria.dto.response;

import com.pizzaria.entity.StatusPedido;
import java.util.UUID;

public record StatusEntregaResponse(UUID pedidoId, StatusPedido status) {
}
