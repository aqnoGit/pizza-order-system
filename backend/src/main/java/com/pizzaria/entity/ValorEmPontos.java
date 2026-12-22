package com.pizzaria.entity;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Quantos pontos custa um preço: 1 ponto vale R$ 0,09, arredondado para cima de 10 em 10. */
public final class ValorEmPontos {

    public static final BigDecimal VALOR_DO_PONTO = new BigDecimal("0.09");
    private static final BigDecimal DEZ = BigDecimal.TEN;

    private ValorEmPontos() {
    }

    /** Null quando não há preço. */
    public static Integer de(BigDecimal preco) {
        if (preco == null) {
            return null;
        }
        return preco.divide(VALOR_DO_PONTO.multiply(DEZ), 0, RoundingMode.CEILING).multiply(DEZ).intValueExact();
    }
}
