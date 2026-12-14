package com.pizzaria.mapper;

import com.pizzaria.dto.response.MesaResponse;
import com.pizzaria.entity.Mesa;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.springframework.stereotype.Component;

@Component
public class MesaMapper {

    public MesaResponse paraResponse(Mesa mesa) {
        return paraResponse(mesa, null, null);
    }

    public MesaResponse paraResponse(Mesa mesa, BigDecimal valorComanda, LocalDateTime comandaAbertaEm) {
        return new MesaResponse(mesa.getId(), mesa.getNumero(), mesa.getStatus(), mesa.isAtiva(), valorComanda,
                comandaAbertaEm);
    }
}
