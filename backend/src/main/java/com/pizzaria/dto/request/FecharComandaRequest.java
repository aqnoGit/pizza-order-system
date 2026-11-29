package com.pizzaria.dto.request;

import com.pizzaria.entity.FormaPagamento;

public record FecharComandaRequest(String observacao, FormaPagamento formaPagamento) {
}
