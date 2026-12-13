package com.pizzaria.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.pizzaria.entity.Produto;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EntregasServiceNomeTest {

    private static Produto produto(String nome, String categoria) {
        return new Produto(UUID.randomUUID(), nome, null, BigDecimal.TEN, categoria, true);
    }

    @Test
    void calzoneGanhaAPalavraCalzoneAntesDoSabor() {
        assertThat(EntregasService.nomeComCategoria("Calpira", produto("Calpira", "Calzone"))).isEqualTo("Calzone Calpira");
    }

    @Test
    void naoRepeteQuandoONomeJaComecaComCalzone() {
        assertThat(EntregasService.nomeComCategoria("Calzone de Frango", produto("Calzone de Frango", "Calzone")))
                .isEqualTo("Calzone de Frango");
    }

    @Test
    void outrosItensFicamComONome() {
        assertThat(EntregasService.nomeComCategoria("Fanta", produto("Fanta", "Bebidas"))).isEqualTo("Fanta");
        assertThat(EntregasService.nomeComCategoria("Item", null)).isEqualTo("Item");
    }
}
