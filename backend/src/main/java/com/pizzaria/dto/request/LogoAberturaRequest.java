package com.pizzaria.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record LogoAberturaRequest(@NotNull @Min(10) @Max(80) Integer logoLargura, @NotNull @Min(0) @Max(90) Integer logoTopo) {
}
