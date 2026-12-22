package com.pizzaria.entity;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CarteiraDePontosTest {

    private static final LocalDateTime INICIO = LocalDateTime.of(2026, 1, 10, 20, 0);
    private final UUID clienteId = UUID.randomUUID();

    @Test
    void ganhoSomaEResgateDesconta() {
        List<PontosMovimento> movimentos = List.of(
                ganho(500, INICIO),
                movimento(TipoMovimentoPontos.RESGATE, UUID.randomUUID(), 100, INICIO.plusDays(1)));

        CarteiraDePontos.Saldo saldo = CarteiraDePontos.saldo(movimentos, INICIO.plusDays(2));

        assertThat(saldo.pontos()).isEqualTo(400);
        assertThat(saldo.venceEm()).isEqualTo(INICIO.plusMonths(12));
        assertThat(saldo.pontosVencendo()).isEqualTo(400);
    }

    @Test
    void ficarSemPedirNaoVenceOsPontos() {
        List<PontosMovimento> movimentos = List.of(ganho(500, INICIO));

        // Meses sem pedir não fazem diferença: o ponto só vence nos 12 meses.
        assertThat(CarteiraDePontos.saldo(movimentos, INICIO.plusMonths(11)).pontos()).isEqualTo(500);
        assertThat(CarteiraDePontos.saldo(movimentos, INICIO.plusMonths(12))).isEqualTo(new CarteiraDePontos.Saldo(0, null, 0));
    }

    @Test
    void cadaPontoValeDozeMeses() {
        List<PontosMovimento> movimentos = new ArrayList<>(List.of(ganho(300, INICIO)));
        for (int mes = 2; mes <= 12; mes += 2) {
            movimentos.add(ganho(100, INICIO.plusMonths(mes)));
        }

        CarteiraDePontos.Saldo saldo = CarteiraDePontos.saldo(movimentos, INICIO.plusMonths(12).plusDays(1));

        assertThat(saldo.pontos()).isEqualTo(600);
        // O lote mais antigo que sobrou é o do mês 2: vale até o mês 14, e só ele some nessa data.
        assertThat(saldo.venceEm()).isEqualTo(INICIO.plusMonths(14));
        assertThat(saldo.pontosVencendo()).isEqualTo(100);
    }

    @Test
    void resgateUsaPrimeiroOsPontosMaisAntigos() {
        List<PontosMovimento> movimentos = List.of(
                ganho(300, INICIO),
                ganho(300, INICIO.plusMonths(2)),
                movimento(TipoMovimentoPontos.RESGATE, UUID.randomUUID(), 400, INICIO.plusMonths(4)),
                ganho(100, INICIO.plusMonths(6)),
                ganho(100, INICIO.plusMonths(8)),
                ganho(100, INICIO.plusMonths(10)));

        // Sobram 200 do segundo ganho (vale até o mês 14) + 300 dos últimos.
        CarteiraDePontos.Saldo saldo = CarteiraDePontos.saldo(movimentos, INICIO.plusMonths(12).plusDays(1));
        assertThat(saldo.pontos()).isEqualTo(500);
        assertThat(saldo.venceEm()).isEqualTo(INICIO.plusMonths(14));
        assertThat(saldo.pontosVencendo()).isEqualTo(200);
    }

    @Test
    void estornoDevolveOsPontosDoResgate() {
        UUID pedidoId = UUID.randomUUID();
        List<PontosMovimento> movimentos = List.of(
                ganho(1000, INICIO),
                movimento(TipoMovimentoPontos.RESGATE, pedidoId, 900, INICIO.plusDays(1)),
                movimento(TipoMovimentoPontos.ESTORNO, pedidoId, 900, INICIO.plusDays(1).plusHours(1)));

        assertThat(CarteiraDePontos.saldo(movimentos, INICIO.plusDays(2)).pontos()).isEqualTo(1000);
    }

    @Test
    void semMovimentosNaoTemSaldo() {
        assertThat(CarteiraDePontos.saldo(List.of(), INICIO)).isEqualTo(new CarteiraDePontos.Saldo(0, null, 0));
    }

    private PontosMovimento ganho(int pontos, LocalDateTime quando) {
        return movimento(TipoMovimentoPontos.GANHO, UUID.randomUUID(), pontos, quando);
    }

    private PontosMovimento movimento(TipoMovimentoPontos tipo, UUID pedidoId, int pontos, LocalDateTime quando) {
        return new PontosMovimento(clienteId, pedidoId, tipo, pontos, quando);
    }
}
