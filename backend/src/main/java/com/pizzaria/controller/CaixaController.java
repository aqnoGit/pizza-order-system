package com.pizzaria.controller;

import com.pizzaria.dto.request.AbrirCaixaRequest;
import com.pizzaria.dto.request.FecharCaixaRequest;
import com.pizzaria.dto.request.RegistrarEntradaCaixaRequest;
import com.pizzaria.dto.request.RegistrarSaidaCaixaRequest;
import com.pizzaria.dto.response.ResumoCaixaResponse;
import com.pizzaria.service.CaixaService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/caixa")
@RequiredArgsConstructor
public class CaixaController {

    private final CaixaService caixaService;

    @GetMapping("/atual")
    public ResumoCaixaResponse caixaAtual() {
        return caixaService.caixaAtual();
    }

    @PostMapping("/abertura")
    @ResponseStatus(HttpStatus.CREATED)
    public ResumoCaixaResponse abrir(@Valid @RequestBody AbrirCaixaRequest requisicao, Authentication autenticacao) {
        return caixaService.abrir(requisicao, UUID.fromString(autenticacao.getName()));
    }

    @PostMapping("/entradas")
    @ResponseStatus(HttpStatus.CREATED)
    public ResumoCaixaResponse registrarEntrada(@Valid @RequestBody RegistrarEntradaCaixaRequest requisicao) {
        return caixaService.registrarEntrada(requisicao);
    }

    @PostMapping("/saidas")
    @ResponseStatus(HttpStatus.CREATED)
    public ResumoCaixaResponse registrarSaida(@Valid @RequestBody RegistrarSaidaCaixaRequest requisicao) {
        return caixaService.registrarSaida(requisicao);
    }

    @PostMapping("/fechamento")
    public ResumoCaixaResponse fechar(@Valid @RequestBody FecharCaixaRequest requisicao) {
        return caixaService.fechar(requisicao);
    }

    @GetMapping("/historico")
    public List<ResumoCaixaResponse> historico() {
        return caixaService.historico();
    }
}
