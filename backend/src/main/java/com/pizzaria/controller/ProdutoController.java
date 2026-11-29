package com.pizzaria.controller;

import com.pizzaria.dto.request.AlterarDisponibilidadeProdutoRequest;
import com.pizzaria.dto.request.ProdutoRequest;
import com.pizzaria.dto.response.ProdutoResponse;
import com.pizzaria.service.ProdutoService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/produtos")
@RequiredArgsConstructor
public class ProdutoController {

    private final ProdutoService produtoService;

    @GetMapping
    public List<ProdutoResponse> listar() {
        return produtoService.listar();
    }

    @PostMapping
    public ResponseEntity<ProdutoResponse> criar(@Valid @RequestBody ProdutoRequest requisicao) {
        ProdutoResponse produto = produtoService.criar(requisicao);
        return ResponseEntity.created(URI.create("/produtos/" + produto.id())).body(produto);
    }

    @PutMapping("/{id}")
    public ProdutoResponse atualizar(@PathVariable UUID id, @Valid @RequestBody ProdutoRequest requisicao) {
        return produtoService.atualizar(id, requisicao);
    }

    @PatchMapping("/{id}/disponibilidade")
    public ProdutoResponse alterarDisponibilidade(@PathVariable UUID id,
            @Valid @RequestBody AlterarDisponibilidadeProdutoRequest requisicao) {
        return produtoService.alterarDisponibilidade(id, requisicao.disponivel());
    }
}
