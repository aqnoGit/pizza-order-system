package com.pizzaria.dto.request;

import jakarta.validation.constraints.Size;

/** Observação opcional que o admin registra ao confirmar a entrega ou a retirada. */
public record ConfirmarEntregaRequest(@Size(max = 200) String observacao, Boolean pago) {

    public boolean semPagamento() {
        return Boolean.FALSE.equals(pago);
    }
}
