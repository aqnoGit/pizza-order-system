package com.pizzaria.dto.request;

import com.pizzaria.entity.FormaPagamento;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record CriarPedidoEntregaRequest(List<@Valid ItemPedidoRequest> itens,
        @Valid EnderecoEntregaRequest endereco,
        @NotNull FormaPagamento pagamento,
        @Size(max = 500) String observacao,
        Boolean retirada,
        @Positive @Digits(integer = 5, fraction = 2) BigDecimal trocoPara,
        Boolean cartaoNaEntrega,
        @Size(max = 10) List<@Valid PromocaoPedidoRequest> promocoes) {

    public List<ItemPedidoRequest> itensOuVazio() {
        return itens == null ? List.of() : itens;
    }

    public List<PromocaoPedidoRequest> promocoesOuVazio() {
        return promocoes == null ? List.of() : promocoes;
    }

    @AssertTrue(message = "O pedido precisa ter pelo menos um item")
    public boolean isPedidoComItens() {
        return !itensOuVazio().isEmpty() || !promocoesOuVazio().isEmpty();
    }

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
