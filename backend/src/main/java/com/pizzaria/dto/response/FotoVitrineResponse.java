package com.pizzaria.dto.response;

import com.pizzaria.entity.LocalFoto;
import java.util.UUID;

public record FotoVitrineResponse(UUID id, LocalFoto local, Integer ordem, Integer logoLargura, Integer logoTopo) {
}
