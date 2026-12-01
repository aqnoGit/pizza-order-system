package com.pizzaria.controller;

import com.pizzaria.dto.response.EntregasPedidoResponse;
import com.pizzaria.service.EntregasService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/entregas")
@RequiredArgsConstructor
public class EntregasController {

    private final EntregasService entregasService;

    @GetMapping
    public List<EntregasPedidoResponse> listar() {
        return entregasService.listarParaEntrega();
    }
}
