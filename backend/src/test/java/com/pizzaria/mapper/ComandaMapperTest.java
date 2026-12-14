package com.pizzaria.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import com.pizzaria.dto.response.ComandaDetalhesResponse;
import com.pizzaria.dto.response.ComandaResponse;
import com.pizzaria.dto.response.ItemComandaResponse;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.Precos;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.StatusComanda;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ComandaMapperTest {

    private final ComandaMapper comandaMapper = new ComandaMapper();

    @Test
    void copiaTodosOsCamposDaComanda() {
        LocalDateTime abertaEm = LocalDateTime.now();
        Comanda comanda = new Comanda(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), StatusComanda.ABERTA,
                abertaEm, null, BigDecimal.ZERO, "sem cebola");

        ComandaResponse resposta = comandaMapper.paraResponse(comanda);

        assertThat(resposta).isEqualTo(new ComandaResponse(comanda.getId(), comanda.getMesaId(),
                comanda.getGarcomId(), StatusComanda.ABERTA, abertaEm, null, BigDecimal.ZERO,
                "sem cebola"));
    }

    @Test
    void detalhesCopiamOsCamposEIniciamSemItens() {
        LocalDateTime abertaEm = LocalDateTime.now();
        Comanda comanda = new Comanda(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), StatusComanda.ABERTA,
                abertaEm, null, BigDecimal.ZERO, "sem cebola");

        ComandaDetalhesResponse resposta = comandaMapper.paraDetalhes(comanda, List.of(), Map.of());

        assertThat(resposta).isEqualTo(new ComandaDetalhesResponse(comanda.getId(), comanda.getMesaId(),
                comanda.getGarcomId(), StatusComanda.ABERTA, abertaEm, null, BigDecimal.ZERO, List.of()));
    }

    @Test
    void detalhesMostramOsItensDosPedidos() {
        Comanda comanda = new Comanda(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), StatusComanda.ABERTA,
                LocalDateTime.now(), null, new BigDecimal("16.00"), null);
        Produto refrigerante = Produto.criar("Refrigerante", null, new Precos(new BigDecimal("8.00"), null, null),
                "Bebidas", true);
        ItemPedido item = ItemPedido.de(refrigerante, 2);

        ComandaDetalhesResponse resposta = comandaMapper.paraDetalhes(comanda, List.of(item),
                Map.of(refrigerante.getId(), "Refrigerante"));

        assertThat(resposta.itens()).containsExactly(
                new ItemComandaResponse("Refrigerante", 2, new BigDecimal("8.00"), new BigDecimal("16.00"), null, null, null));
    }
}
