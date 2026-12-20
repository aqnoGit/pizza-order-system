package com.pizzaria.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;
import java.util.List;

/** Só os dias em que a pizzaria abre; dia ISO: 1 = segunda ... 7 = domingo. */
public record HorarioAtendimentoRequest(@NotNull List<@NotNull @Valid Dia> dias) {

    public record Dia(@NotNull @Min(1) @Max(7) Integer dia, @NotNull LocalTime abreAs, @NotNull LocalTime fechaAs) {
    }
}
