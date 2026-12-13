package com.pizzaria.dto.request;

import com.pizzaria.entity.FormaPagamento;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record CriarPedidoEntregaRequest(@NotEmpty List<@Valid ItemPedidoRequest> itens,
        @Valid EnderecoEntregaRequest endereco,
        @NotNull FormaPagamento pagamento,
        @Size(max = 500) String observacao,
        Boolean retirada,
        @Positive @Digits(integer = 5, fraction = 2) BigDecimal trocoPara,
        Boolean cartaoNaEntrega) {

    public boolean pagaCartaoNaEntrega() {
        return Boolean.TRUE.equals(cartaoNaEntrega);
    }

    @AssertTrue(message = "Maquininha so vale para pagamento com cartao")
    public boolean isMaquininhaSoComCartao() {
        return !pagaCartaoNaEntrega() || pagamento == FormaPagamento.CARTAO;
    }

    public boolean ehRetirada() {
        return Boolean.TRUE.equals(retirada);
    }

    @AssertTrue(message = "Informe o endereco de entrega")
    public boolean isEnderecoInformado() {
        return ehRetirada() || endereco != null;
    }
}
