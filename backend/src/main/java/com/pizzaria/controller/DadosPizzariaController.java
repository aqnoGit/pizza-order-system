package com.pizzaria.controller;

import com.pizzaria.dto.request.DadosPizzariaRequest;
import com.pizzaria.dto.response.DadosPizzariaResponse;
import com.pizzaria.service.DadosPizzariaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Dados da pizzaria: o app do cliente lê; só a gestão altera. */
@RestController
@RequestMapping("/pizzaria")
@RequiredArgsConstructor
public class DadosPizzariaController {

    private final DadosPizzariaService service;

    @GetMapping
    public DadosPizzariaResponse buscar() {
        return service.buscar();
    }

    @PutMapping
    public DadosPizzariaResponse alterar(@Valid @RequestBody DadosPizzariaRequest requisicao) {
        return service.alterar(requisicao);
    }
}
