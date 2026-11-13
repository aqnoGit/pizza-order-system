package com.pizzaria.controller;

import com.pizzaria.dto.request.AtualizarStatusPedidoRequest;
import com.pizzaria.dto.request.CriarPedidoRequest;
import com.pizzaria.dto.response.PedidoFilaResponse;
import com.pizzaria.dto.response.PedidoResponse;
import com.pizzaria.service.FilaPedidosService;
import com.pizzaria.service.PedidoService;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class PedidoController {

    private final PedidoService pedidoService;
    private final FilaPedidosService filaPedidosService;

    @PostMapping("/comandas/{comandaId}/pedidos")
    public ResponseEntity<PedidoResponse> criar(@PathVariable UUID comandaId,
            @Valid @RequestBody CriarPedidoRequest requisicao) {
        PedidoResponse pedido = pedidoService.criarPresencial(comandaId, requisicao);
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }

    @GetMapping("/pedidos/fila")
    public List<PedidoFilaResponse> listarFila() {
        return filaPedidosService.listarFila();
    }

    @PatchMapping("/pedidos/{id}/status")
    public PedidoResponse atualizarStatus(@PathVariable UUID id,
            @Valid @RequestBody AtualizarStatusPedidoRequest requisicao) {
        return pedidoService.atualizarStatus(id, requisicao.status());
    }
}
