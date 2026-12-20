package com.pizzaria.dto.response;

import java.time.OffsetDateTime;
import java.util.List;

/** horarios: só os dias em que abre, com horas em "HH:mm". */
public record FuncionamentoResponse(boolean aberta, OffsetDateTime alteradoEm, List<HorarioDia> horarios) {

    public record HorarioDia(int dia, String abreAs, String fechaAs) {
    }
}
