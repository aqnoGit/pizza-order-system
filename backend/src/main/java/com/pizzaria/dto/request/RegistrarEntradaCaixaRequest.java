package com.pizzaria.dto.request;

import com.pizzaria.entity.FormaPagamento;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record RegistrarEntradaCaixaRequest(
        @NotNull @Positive BigDecimal valor,
        @NotNull FormaPagamento formaPagamento,
        @NotBlank @Size(max = 140) String descricao) {

    /** Entrada manual é sempre de dinheiro recebido: Pix, cartão ou dinheiro. */
    @AssertTrue(message = "Forma de pagamento deve ser Pix, cartão ou dinheiro")
    public boolean isFormaRecebida() {
        return formaPagamento != FormaPagamento.EM_ABERTO;
    }
}
