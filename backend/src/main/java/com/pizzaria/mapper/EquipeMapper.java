package com.pizzaria.mapper;

import com.pizzaria.dto.response.IntegranteResponse;
import com.pizzaria.entity.Usuario;
import org.springframework.stereotype.Component;

@Component
public class EquipeMapper {

    public IntegranteResponse paraResponse(Usuario usuario) {
        return new IntegranteResponse(
                usuario.getId(),
                usuario.getNomeCompleto(),
                usuario.getNome(),
                usuario.getPerfil().name(),
                usuario.isAtivo(),
                usuario.isBloqueado());
    }
}
