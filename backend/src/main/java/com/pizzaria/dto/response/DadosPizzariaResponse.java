package com.pizzaria.dto.response;

import java.math.BigDecimal;

/** endereco: os campos juntos numa linha, para o app do cliente e as mensagens. */
public record DadosPizzariaResponse(String nome, String rua, String numero, String bairro, String cidade, String estado,
        String endereco, String whatsapp, BigDecimal taxaEntrega) {
}
