package com.pizzaria.controller;

import com.pizzaria.dto.request.AlterarAtivaPromocaoRequest;
import com.pizzaria.dto.request.PromocaoRequest;
import com.pizzaria.dto.response.PromocaoResponse;
import com.pizzaria.service.PromocaoService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Promoções: a gestão cadastra e liga/desliga; o app do cliente lê só as ativas. */
@RestController
@RequestMapping("/promocoes")
@RequiredArgsConstructor
public class PromocaoController {

    private final PromocaoService service;

    @GetMapping("/ativas")
    public List<PromocaoResponse> listarAtivas() {
        return service.listarAtivas();
    }

    @GetMapping
    public List<PromocaoResponse> listar() {
        return service.listar();
    }

    @PostMapping
    public ResponseEntity<PromocaoResponse> criar(@Valid @RequestBody PromocaoRequest requisicao) {
        PromocaoResponse promocao = service.criar(requisicao);
        return ResponseEntity.created(URI.create("/promocoes/" + promocao.id())).body(promocao);
    }

    @PutMapping("/{id}")
    public PromocaoResponse atualizar(@PathVariable UUID id, @Valid @RequestBody PromocaoRequest requisicao) {
        return service.atualizar(id, requisicao);
    }

    @PatchMapping("/{id}/ativa")
    public PromocaoResponse alterarAtiva(@PathVariable UUID id,
            @Valid @RequestBody AlterarAtivaPromocaoRequest requisicao) {
        return service.alterarAtiva(id, requisicao.ativa());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
