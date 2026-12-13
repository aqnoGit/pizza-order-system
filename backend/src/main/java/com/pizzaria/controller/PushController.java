package com.pizzaria.controller;

import com.pizzaria.dto.request.PushInscricaoRequest;
import com.pizzaria.dto.response.ChavePushResponse;
import com.pizzaria.service.PushService;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/push")
@RequiredArgsConstructor
public class PushController {

    private final PushService pushService;

    @GetMapping("/chave-publica")
    public ChavePushResponse chavePublica() {
        return pushService.chavePublica();
    }

    @PostMapping("/inscricoes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void inscrever(@Valid @RequestBody PushInscricaoRequest requisicao, Authentication autenticacao) {
        pushService.inscrever(UUID.fromString(autenticacao.getName()), requisicao);
    }

    @DeleteMapping("/inscricoes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelar(@RequestParam String endpoint) {
        pushService.cancelar(endpoint);
    }
}
