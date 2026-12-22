package com.pizzaria.controller;

import com.pizzaria.dto.response.PontosResponse;
import com.pizzaria.service.PontosService;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/entrega/pontos")
@RequiredArgsConstructor
public class PontosController {

    private final PontosService pontosService;

    @GetMapping
    public PontosResponse consultar(Authentication autenticacao) {
        return pontosService.consultar(UUID.fromString(autenticacao.getName()));
    }
}
