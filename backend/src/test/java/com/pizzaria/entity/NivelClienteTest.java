package com.pizzaria.entity;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class NivelClienteTest {

    @Test
    void nivelPelaQuantidadeDePedidos() {
        assertThat(NivelCliente.dePedidos(0)).isEqualTo(NivelCliente.BRONZE);
        assertThat(NivelCliente.dePedidos(2)).isEqualTo(NivelCliente.BRONZE);
        assertThat(NivelCliente.dePedidos(3)).isEqualTo(NivelCliente.PRATA);
        assertThat(NivelCliente.dePedidos(8)).isEqualTo(NivelCliente.PRATA);
        assertThat(NivelCliente.dePedidos(9)).isEqualTo(NivelCliente.OURO);
        assertThat(NivelCliente.OURO.proximo()).isNull();
        assertThat(NivelCliente.BRONZE.proximo()).isEqualTo(NivelCliente.PRATA);
    }
}
