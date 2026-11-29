package com.pizzaria.dto.response;

import com.pizzaria.entity.StatusMesa;
import java.math.BigDecimal;
import java.util.UUID;

public record MesaResponse(UUID id, Integer numero, StatusMesa status, boolean ativa, BigDecimal valorComanda) {
}
