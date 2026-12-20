package com.pizzaria.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.ItemPromocao;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.Promocao;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PromocaoServiceRepartirTest {

    private static Produto produto(String nome, String preco) {
        return new Produto(UUID.randomUUID(), nome, null, new BigDecimal(preco), "Bebidas", true);
    }

    private static BigDecimal total(List<ItemPedido> itens) {
        return itens.stream().map(ItemPedido::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Test
    void repartePrecoDaPromocaoSemPerderCentavos() {
        Produto a = produto("A", "10.00");
        Produto b = produto("B", "7.00");
        Promocao promocao = Promocao.criar("Combo", null, new BigDecimal("20.00"),
                List.of(new ItemPromocao(a.getId(), null, 1), new ItemPromocao(b.getId(), null, 3)));

        List<ItemPedido> itens = PromocaoService.repartir(
                List.of(ItemPedido.de(a, 1), ItemPedido.de(b, 3)), promocao, 1);

        assertThat(total(itens)).isEqualByComparingTo("20.00");
        assertThat(itens).allSatisfy(item -> {
            assertThat(item.getPromocaoId()).isEqualTo(promocao.getId());
            assertThat(item.getPromocaoNome()).isEqualTo("Combo");
        });
        assertThat(itens.stream().filter(item -> item.getProdutoId().equals(b.getId()))
                .mapToInt(ItemPedido::getQuantidade).sum()).isEqualTo(3);
    }

    @Test
    void multiplicaPelaQuantidadeDePromocoesPedidas() {
        Produto a = produto("A", "9.99");
        Promocao promocao = Promocao.criar("Leve 3", null, new BigDecimal("25.00"),
                List.of(new ItemPromocao(a.getId(), null, 3)));

        List<ItemPedido> itens = PromocaoService.repartir(List.of(ItemPedido.de(a, 3)), promocao, 2);

        assertThat(total(itens)).isEqualByComparingTo("50.00");
        assertThat(itens.stream().mapToInt(ItemPedido::getQuantidade).sum()).isEqualTo(6);
    }
}
