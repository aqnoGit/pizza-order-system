package com.pizzaria.controller;

import com.pizzaria.dto.request.ConfirmarEntregaRequest;
import com.pizzaria.dto.response.EntregasPedidoResponse;
import com.pizzaria.dto.response.PagamentoEntregaResponse;
import com.pizzaria.service.EntregasService;
import com.pizzaria.service.PagamentoEntregaService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/entregas")
@RequiredArgsConstructor
public class EntregasController {

    private final EntregasService entregasService;
    private final PagamentoEntregaService pagamentoEntregaService;

    @GetMapping
    public List<EntregasPedidoResponse> listar() {
        return entregasService.listarParaEntrega();
    }

    @GetMapping("/pagamentos")
    public List<PagamentoEntregaResponse> listarPagamentos() {
        return pagamentoEntregaService.listar();
    }

    @PatchMapping("/{id}/pagamento")
    public PagamentoEntregaResponse confirmarPagamento(@PathVariable UUID id,
            @Valid @RequestBody(required = false) ConfirmarEntregaRequest requisicao) {
        return pagamentoEntregaService.confirmar(id, requisicao == null ? null : requisicao.observacao());
    }

    @PatchMapping("/{id}/cancelamento")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelar(@PathVariable UUID id) {
        pagamentoEntregaService.cancelar(id);
    }

    @PatchMapping("/{id}/confirmacao-enviada")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void registrarConfirmacaoEnviada(@PathVariable UUID id) {
        pagamentoEntregaService.registrarConfirmacaoEnviada(id);
    }
}
