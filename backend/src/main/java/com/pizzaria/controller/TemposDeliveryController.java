package com.pizzaria.controller;

import com.pizzaria.dto.request.TemposDeliveryRequest;
import com.pizzaria.dto.response.TemposDeliveryResponse;
import com.pizzaria.service.TemposDeliveryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/tempos-delivery")
@RequiredArgsConstructor
public class TemposDeliveryController {

    private final TemposDeliveryService service;

    @GetMapping
    public TemposDeliveryResponse buscar() {
        return service.buscar();
    }

    @PutMapping
    public TemposDeliveryResponse alterar(@Valid @RequestBody TemposDeliveryRequest requisicao) {
        return service.alterar(requisicao);
    }
}
