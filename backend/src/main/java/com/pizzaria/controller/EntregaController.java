package com.pizzaria.controller;

import com.pizzaria.dto.request.ConfirmarEntregaRequest;
import com.pizzaria.dto.request.CriarPedidoEntregaRequest;
import com.pizzaria.dto.response.EntregaPedidoResponse;
import com.pizzaria.service.EntregaService;
import com.pizzaria.service.PagamentoEntregaService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/entrega/pedidos")
@RequiredArgsConstructor
public class EntregaController {

    private final EntregaService entregaService;
    private final PagamentoEntregaService pagamentoEntregaService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EntregaPedidoResponse criar(@Valid @RequestBody CriarPedidoEntregaRequest requisicao,
            Authentication autenticacao) {
        return entregaService.criar(UUID.fromString(autenticacao.getName()), requisicao);
    }

    @GetMapping
    public List<EntregaPedidoResponse> listar(Authentication autenticacao) {
        return entregaService.listar(UUID.fromString(autenticacao.getName()));
    }

    @GetMapping("/{id}")
    public EntregaPedidoResponse buscar(@PathVariable UUID id, Authentication autenticacao) {
        return entregaService.buscar(UUID.fromString(autenticacao.getName()), id);
    }

    @PatchMapping("/{id}/cancelamento")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelar(@PathVariable UUID id, Authentication autenticacao) {
        pagamentoEntregaService.cancelarDoCliente(UUID.fromString(autenticacao.getName()), id);
    }

    @PatchMapping("/{id}/entregue")
    public EntregaPedidoResponse marcarEntregue(@PathVariable UUID id,
            @Valid @RequestBody(required = false) ConfirmarEntregaRequest requisicao) {
        return requisicao == null ? entregaService.marcarEntregue(id, null, true)
                : entregaService.marcarEntregue(id, requisicao.observacao(), !requisicao.semPagamento());
    }
}
