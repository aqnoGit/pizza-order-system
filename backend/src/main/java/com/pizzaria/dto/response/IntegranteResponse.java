package com.pizzaria.dto.response;

import java.util.UUID;

public record IntegranteResponse(UUID id, String nome, String usuario, String perfil, boolean ativo, boolean bloqueado) {
}
