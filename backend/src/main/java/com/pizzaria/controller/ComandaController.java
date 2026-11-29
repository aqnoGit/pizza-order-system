package com.pizzaria.controller;

import com.pizzaria.dto.request.CriarComandaRequest;
import com.pizzaria.dto.request.AlterarAtivaMesaRequest;
import com.pizzaria.dto.request.CriarMesaRequest;
import com.pizzaria.dto.request.FecharComandaRequest;
import com.pizzaria.dto.response.ComandaDetalhesResponse;
import com.pizzaria.dto.response.ComandaResponse;
import com.pizzaria.dto.response.MesaResponse;
import com.pizzaria.service.ComandaService;
import com.pizzaria.service.MesaService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class ComandaController {

    private final ComandaService comandaService;
    private final MesaService mesaService;

    @GetMapping("/mesas")
    public List<MesaResponse> listarMesas() {
        return mesaService.listar();
    }

    @PostMapping("/mesas")
    public ResponseEntity<MesaResponse> criarMesa(@Valid @RequestBody CriarMesaRequest requisicao) {
        MesaResponse mesa = mesaService.criar(requisicao.numero());
        return ResponseEntity.created(URI.create("/mesas/" + mesa.id())).body(mesa);
    }

    @PatchMapping("/mesas/{id}/ativa")
    public MesaResponse alterarAtiva(@PathVariable UUID id, @Valid @RequestBody AlterarAtivaMesaRequest requisicao) {
        return mesaService.alterarAtiva(id, requisicao.ativa());
    }

    @DeleteMapping("/mesas/{id}")
    public ResponseEntity<Void> remover(@PathVariable UUID id) {
        mesaService.remover(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/comandas")
    public ResponseEntity<ComandaResponse> criar(@Valid @RequestBody CriarComandaRequest requisicao,
            Authentication autenticacao) {
        ComandaResponse comanda = comandaService.criar(requisicao, UUID.fromString(autenticacao.getName()));
        return ResponseEntity.created(URI.create("/comandas/" + comanda.id())).body(comanda);
    }

    @GetMapping("/comandas/aberta")
    public ComandaResponse buscarAbertaDaMesa(@RequestParam UUID mesaId) {
        return comandaService.buscarAbertaDaMesa(mesaId);
    }

    @GetMapping("/comandas/{id}")
    public ComandaDetalhesResponse buscarPorId(@PathVariable UUID id) {
        return comandaService.buscarPorId(id);
    }

    @PatchMapping("/comandas/{id}/fechar")
    public ComandaResponse fechar(@PathVariable UUID id,
            @RequestBody(required = false) FecharComandaRequest requisicao) {
        FecharComandaRequest pedido = requisicao == null ? new FecharComandaRequest(null, null) : requisicao;
        return comandaService.fecharComanda(id, pedido);
    }
}
