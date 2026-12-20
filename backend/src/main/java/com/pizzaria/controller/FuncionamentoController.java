package com.pizzaria.controller;

import com.pizzaria.dto.request.FuncionamentoRequest;
import com.pizzaria.dto.request.HorarioAtendimentoRequest;
import com.pizzaria.dto.response.FuncionamentoResponse;
import com.pizzaria.service.FuncionamentoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Pizzaria aberta/fechada: qualquer um consulta; só a gestão muda. */
@RestController
@RequestMapping("/funcionamento")
@RequiredArgsConstructor
public class FuncionamentoController {

    private final FuncionamentoService service;

    @GetMapping
    public FuncionamentoResponse buscar() {
        return service.buscar();
    }

    @PutMapping
    public FuncionamentoResponse alterar(@Valid @RequestBody FuncionamentoRequest requisicao) {
        return service.alterar(requisicao.aberta());
    }

    @PutMapping("/horario")
    public FuncionamentoResponse definirHorario(@Valid @RequestBody HorarioAtendimentoRequest requisicao) {
        return service.definirHorario(requisicao);
    }
}
