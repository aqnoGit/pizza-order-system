package com.pizzaria.controller;

import com.pizzaria.dto.request.AlterarAtivoIntegranteRequest;
import com.pizzaria.dto.request.IntegranteRequest;
import com.pizzaria.dto.response.IntegranteResponse;
import com.pizzaria.service.EquipeService;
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

@RestController
@RequestMapping("/equipe")
@RequiredArgsConstructor
public class EquipeController {

    private final EquipeService equipeService;

    @GetMapping
    public List<IntegranteResponse> listar() {
        return equipeService.listar();
    }

    @PostMapping
    public ResponseEntity<IntegranteResponse> criar(@Valid @RequestBody IntegranteRequest requisicao) {
        IntegranteResponse integrante = equipeService.criar(requisicao);
        return ResponseEntity.created(URI.create("/equipe/" + integrante.id())).body(integrante);
    }

    @PutMapping("/{id}")
    public IntegranteResponse atualizar(@PathVariable UUID id, @Valid @RequestBody IntegranteRequest requisicao) {
        return equipeService.atualizar(id, requisicao);
    }

    @PatchMapping("/{id}/ativo")
    public IntegranteResponse alterarAtivo(@PathVariable UUID id,
            @Valid @RequestBody AlterarAtivoIntegranteRequest requisicao) {
        return equipeService.alterarAtivo(id, requisicao.ativo());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        equipeService.excluir(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/desbloqueio")
    public IntegranteResponse desbloquear(@PathVariable UUID id) {
        return equipeService.desbloquear(id);
    }
}
