package com.pizzaria.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record SaidaCaixaResponse(UUID id, BigDecimal valor, String motivo, LocalDateTime registradaEm) {
}
