package com.pizzaria.entity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.pizzaria.exception.ConflitoException;
import com.pizzaria.exception.ObservacaoInvalidaException;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CaixaTest {

    @Test
    void abreCaixaComoAberto() {
        Caixa caixa = Caixa.abrir(UUID.randomUUID(), new BigDecimal("200.00"));

        assertThat(caixa.estaAberto()).isTrue();
        assertThat(caixa.getStatus()).isEqualTo(StatusCaixa.ABERTO);
        assertThat(caixa.getFundoAbertura()).isEqualByComparingTo("200.00");
    }

    @Test
    void fechaCaixaRegistrandoValorContadoEObservacao() {
        Caixa caixa = Caixa.abrir(UUID.randomUUID(), BigDecimal.ZERO);

        caixa.fechar(new BigDecimal("470.00"), "conferido");

        assertThat(caixa.getStatus()).isEqualTo(StatusCaixa.FECHADO);
        assertThat(caixa.getValorContado()).isEqualByComparingTo("470.00");
        assertThat(caixa.getObservacao()).isEqualTo("conferido");
        assertThat(caixa.getFechadoEm()).isNotNull();
    }

    @Test
    void naoFechaCaixaJaFechado() {
        Caixa caixa = Caixa.abrir(UUID.randomUUID(), BigDecimal.ZERO);
        caixa.fechar(BigDecimal.ZERO, null);

        assertThatThrownBy(() -> caixa.fechar(BigDecimal.ZERO, null)).isInstanceOf(ConflitoException.class);
    }

    @Test
    void recusaObservacaoAcimaDoLimite() {
        Caixa caixa = Caixa.abrir(UUID.randomUUID(), BigDecimal.ZERO);

        assertThatThrownBy(() -> caixa.fechar(BigDecimal.ZERO, "a".repeat(Caixa.TAMANHO_MAXIMO_OBSERVACAO + 1)))
                .isInstanceOf(ObservacaoInvalidaException.class);
    }

    @Test
    void esperadoEmCaixaSomaFundoEDinheiroMenosSaidas() {
        Caixa caixa = Caixa.abrir(UUID.randomUUID(), new BigDecimal("200.00"));

        BigDecimal esperado = caixa.esperadoEmCaixa(new BigDecimal("420.00"), new BigDecimal("150.00"));

        assertThat(esperado).isEqualByComparingTo("470.00");
    }
}
