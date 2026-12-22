package com.pizzaria.entity;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class ValorEmPontosTest {

    @Test
    void arredondaParaCimaDeDezEmDez() {
        assertThat(ValorEmPontos.de(new BigDecimal("49.00"))).isEqualTo(550);
        assertThat(ValorEmPontos.de(new BigDecimal("55.00"))).isEqualTo(620);
        assertThat(ValorEmPontos.de(new BigDecimal("18.50"))).isEqualTo(210);
        assertThat(ValorEmPontos.de(new BigDecimal("3.00"))).isEqualTo(40);
        assertThat(ValorEmPontos.de(new BigDecimal("9.00"))).isEqualTo(100);
    }

    @Test
    void semPrecoNaoTemValor() {
        assertThat(ValorEmPontos.de(null)).isNull();
    }
}
