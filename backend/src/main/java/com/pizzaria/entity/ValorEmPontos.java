package com.pizzaria.entity;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Quantos pontos custa um preço: 1 ponto vale R$ 0,10, arredondado para cima de 10 em 10.
 * A pizza grande não sai só com pontos: o cliente paga {@link #DINHEIRO_NA_GRANDE} junto, e os pontos dela
 * valem o preço menos {@link #ABATIMENTO_NA_GRANDE} (R$ 55,00 = 350 pts + R$ 30,00).
 */
public final class ValorEmPontos {

    public static final BigDecimal VALOR_DO_PONTO = new BigDecimal("0.10");
    public static final BigDecimal DINHEIRO_NA_GRANDE = new BigDecimal("30.00");
    public static final BigDecimal ABATIMENTO_NA_GRANDE = new BigDecimal("20.00");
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

    /** Parte em dinheiro de um item trocado por pontos: só a pizza grande tem. */
    public static BigDecimal dinheiroDa(TamanhoPizza tamanho) {
        return tamanho == TamanhoPizza.GRANDE ? DINHEIRO_NA_GRANDE : BigDecimal.ZERO;
    }

    /** Pontos de um sabor no tamanho: na grande, o preço menos o abatimento. Null quando não há preço. */
    public static Integer daPizza(BigDecimal preco, TamanhoPizza tamanho) {
        if (preco == null) {
            return null;
        }
        BigDecimal abatimento = tamanho == TamanhoPizza.GRANDE ? ABATIMENTO_NA_GRANDE : BigDecimal.ZERO;
        return de(preco.subtract(abatimento).max(BigDecimal.ZERO));
    }
}
