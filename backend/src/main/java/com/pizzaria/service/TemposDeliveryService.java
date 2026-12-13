package com.pizzaria.service;

import com.pizzaria.dto.request.TemposDeliveryRequest;
import com.pizzaria.dto.response.TemposDeliveryResponse;
import com.pizzaria.entity.TemposDelivery;
import com.pizzaria.repository.TemposDeliveryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TemposDeliveryService {

    private final TemposDeliveryRepository repository;

    @Transactional(readOnly = true)
    public TemposDeliveryResponse buscar() {
        return paraResponse(atual());
    }

    @Transactional
    public TemposDeliveryResponse alterar(TemposDeliveryRequest requisicao) {
        TemposDelivery tempos = atual();
        tempos.alterar(requisicao.entregaMin(), requisicao.retiradaMin());
        return paraResponse(tempos);
    }

    private TemposDelivery atual() {
        return repository.findById(TemposDelivery.ID_UNICO).orElseThrow();
    }

    private static TemposDeliveryResponse paraResponse(TemposDelivery tempos) {
        return new TemposDeliveryResponse(tempos.getEntregaMin(), tempos.getRetiradaMin());
    }
}
