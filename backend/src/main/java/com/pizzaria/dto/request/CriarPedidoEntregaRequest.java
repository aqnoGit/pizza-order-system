package com.pizzaria.dto.request;

import com.pizzaria.entity.FormaPagamento;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CriarPedidoEntregaRequest(@NotEmpty List<@Valid ItemPedidoRequest> itens,
        @Valid EnderecoEntregaRequest endereco,
        @NotNull FormaPagamento pagamento,
        @Size(max = 500) String observacao,
        Boolean retirada) {

    public boolean ehRetirada() {
        return Boolean.TRUE.equals(retirada);
    }

    @AssertTrue(message = "Informe o endereco de entrega")
    public boolean isEnderecoInformado() {
        return ehRetirada() || endereco != null;
    }
}
