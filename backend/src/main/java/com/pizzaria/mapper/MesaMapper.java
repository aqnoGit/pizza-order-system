package com.pizzaria.mapper;

import com.pizzaria.dto.response.MesaResponse;
import com.pizzaria.entity.Mesa;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
public class MesaMapper {

    public MesaResponse paraResponse(Mesa mesa) {
        return paraResponse(mesa, null);
    }

    public MesaResponse paraResponse(Mesa mesa, BigDecimal valorComanda) {
        return new MesaResponse(mesa.getId(), mesa.getNumero(), mesa.getStatus(), mesa.isAtiva(), valorComanda);
    }
}
