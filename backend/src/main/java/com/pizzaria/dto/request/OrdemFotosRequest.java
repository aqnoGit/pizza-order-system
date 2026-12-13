package com.pizzaria.dto.request;

import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public record OrdemFotosRequest(@NotNull List<UUID> ids) {
}
