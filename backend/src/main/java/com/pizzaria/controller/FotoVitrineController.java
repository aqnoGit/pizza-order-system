package com.pizzaria.controller;

import com.pizzaria.dto.request.FotoVitrineRequest;
import com.pizzaria.dto.request.LogoAberturaRequest;
import com.pizzaria.dto.request.OrdemFotosRequest;
import com.pizzaria.dto.response.FotoVitrineResponse;
import com.pizzaria.entity.FotoVitrine;
import com.pizzaria.service.FotoVitrineService;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/vitrine/fotos")
@RequiredArgsConstructor
public class FotoVitrineController {

    private final FotoVitrineService servico;

    @GetMapping
    public List<FotoVitrineResponse> listar() {
        return servico.listar();
    }

    /** A imagem de um id nunca muda (trocar a foto cria outro id), então pode ficar em cache. */
    @GetMapping("/{id}")
    public ResponseEntity<byte[]> imagem(@PathVariable UUID id) {
        FotoVitrine foto = servico.buscar(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(foto.getTipo()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .body(foto.getConteudo());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FotoVitrineResponse adicionar(@Valid @RequestBody FotoVitrineRequest requisicao) {
        return servico.adicionar(requisicao);
    }

    @PutMapping("/{id}/logo")
    public FotoVitrineResponse ajustarLogo(@PathVariable UUID id, @Valid @RequestBody LogoAberturaRequest requisicao) {
        return servico.ajustarLogo(id, requisicao);
    }

    @PutMapping("/ordem")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ordenar(@Valid @RequestBody OrdemFotosRequest requisicao) {
        servico.ordenarCarrossel(requisicao.ids());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remover(@PathVariable UUID id) {
        servico.remover(id);
    }
}
