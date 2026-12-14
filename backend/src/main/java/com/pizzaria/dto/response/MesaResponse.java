package com.pizzaria.dto.response;

import com.pizzaria.entity.StatusMesa;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/** comandaAbertaEm: quando a comanda aberta da mesa começou (null se a mesa está livre). */
public record MesaResponse(UUID id, Integer numero, StatusMesa status, boolean ativa, BigDecimal valorComanda,
        LocalDateTime comandaAbertaEm) {
}
