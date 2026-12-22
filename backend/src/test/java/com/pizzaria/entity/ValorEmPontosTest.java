package com.pizzaria.entity;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class ValorEmPontosTest {

    @Test
    void arredondaParaCimaDeDezEmDez() {
        assertThat(ValorEmPontos.de(new BigDecimal("49.00"))).isEqualTo(490);
        assertThat(ValorEmPontos.de(new BigDecimal("18.50"))).isEqualTo(190);
        assertThat(ValorEmPontos.de(new BigDecimal("3.00"))).isEqualTo(30);
        assertThat(ValorEmPontos.de(new BigDecimal("9.00"))).isEqualTo(90);
    }

    @Test
    void grandeTemParteEmDinheiro() {
        // R$ 55,00: 350 pts + R$ 30,00.
        assertThat(ValorEmPontos.daPizza(new BigDecimal("55.00"), TamanhoPizza.GRANDE)).isEqualTo(350);
        assertThat(ValorEmPontos.dinheiroDa(TamanhoPizza.GRANDE)).isEqualByComparingTo("30.00");
        assertThat(ValorEmPontos.daPizza(new BigDecimal("49.00"), TamanhoPizza.MEDIA)).isEqualTo(490);
        assertThat(ValorEmPontos.dinheiroDa(TamanhoPizza.MEDIA)).isZero();
        assertThat(ValorEmPontos.dinheiroDa(null)).isZero();
    }

    @Test
    void semPrecoNaoTemValor() {
        assertThat(ValorEmPontos.de(null)).isNull();
    }
}
