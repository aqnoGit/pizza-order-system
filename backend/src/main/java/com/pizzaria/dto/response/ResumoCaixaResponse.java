package com.pizzaria.dto.response;

import com.pizzaria.entity.StatusCaixa;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ResumoCaixaResponse(
        UUID id,
        StatusCaixa status,
        String responsavel,
        LocalDateTime abertoEm,
        LocalDateTime fechadoEm,
        BigDecimal fundoAbertura,
        List<EntradaPorFormaResponse> entradasPorForma,
        BigDecimal totalEntradas,
        List<EntradaCaixaResponse> entradas,
        List<SaidaCaixaResponse> saidas,
        BigDecimal totalSaidas,
        BigDecimal esperadoEmCaixa,
        BigDecimal valorContado,
        String observacao) {
}
