package com.pizzaria.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * Nenhum campo é obrigatório (vazio fica vazio). whatsapp: só dígitos, com DDI 55 e DDD.
 * estado: sigla da UF. O nome não entra.
 */
public record DadosPizzariaRequest(
        @Size(max = 120) String rua,
        @Size(max = 10) String numero,
        @Size(max = 60) String bairro,
        @Size(max = 60) String cidade,
        @Pattern(regexp = "([A-Za-z]{2})?") String estado,
        @Pattern(regexp = "(55\\d{10,11})?") String whatsapp,
        @DecimalMin("0.00") @DecimalMax("999.99") @Digits(integer = 3, fraction = 2) BigDecimal taxaEntrega) {
}
