package com.pizzaria.entity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.pizzaria.exception.ProdutoInvalidoException;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

class ItemPedidoTest {

    @Test
    void cobraOSaborMaisCaroNoTamanhoEscolhido() {
        Produto calabresa = pizza("Calabresa", "30.00", "40.00");
        Produto chocolate = pizzaDoce("Chocolate", "35.00", "45.00");

        ItemPedido item = ItemPedido.pizza(List.of(calabresa, chocolate), null, TamanhoPizza.GRANDE, 1, null);

        assertThat(item.getPrecoUnitario()).isEqualByComparingTo("45.00");
    }

    @Test
    void somaOPrecoDaBordaAoPrecoDaPizza() {
        Produto calabresa = pizza("Calabresa", "30.00", "40.00");
        Produto catupiry = borda("Catupiry Original", "14.00");

        ItemPedido item = ItemPedido.pizza(List.of(calabresa), catupiry, TamanhoPizza.GRANDE, 1, "sem cebola");

        assertThat(item.getPrecoUnitario()).isEqualByComparingTo("54.00");
        assertThat(item.getBordaId()).isEqualTo(catupiry.getId());
        assertThat(item.getObservacao()).isEqualTo("sem cebola");
    }

    @Test
    void guardaOsSaboresNaOrdemEscolhida() {
        Produto calabresa = pizza("Calabresa", "30.00", "40.00");
        Produto chocolate = pizzaDoce("Chocolate", "35.00", "45.00");

        ItemPedido item = ItemPedido.pizza(List.of(calabresa, chocolate), null, TamanhoPizza.MEDIA, 1, null);

        assertThat(item.getSaboresIds()).containsExactly(calabresa.getId(), chocolate.getId());
        assertThat(item.getProdutoId()).isEqualTo(calabresa.getId());
    }

    @Test
    void naoAceitaMaisDeDoisSabores() {
        Produto a = pizza("A", "30.00", "40.00");
        Produto b = pizza("B", "30.00", "40.00");
        Produto c = pizza("C", "30.00", "40.00");

        assertThatThrownBy(() -> ItemPedido.pizza(List.of(a, b, c), null, TamanhoPizza.MEDIA, 1, null))
                .isInstanceOf(ProdutoInvalidoException.class)
                .hasMessage(ItemPedido.MENSAGEM_SABORES_INVALIDOS);
    }

    @Test
    void naoAceitaSaborQueNaoEPizza() {
        Produto calabresa = pizza("Calabresa", "30.00", "40.00");
        Produto refrigerante = Produto.criar("Refrigerante", null, new Precos(new BigDecimal("8.00"), null, null),
                "Bebidas", true);

        assertThatThrownBy(() -> ItemPedido.pizza(List.of(calabresa, refrigerante), null, TamanhoPizza.MEDIA, 1, null))
                .isInstanceOf(ProdutoInvalidoException.class)
                .hasMessage(ItemPedido.MENSAGEM_SABOR_NAO_E_PIZZA);
    }

    @Test
    void naoAceitaPizzaComoBorda() {
        Produto calabresa = pizza("Calabresa", "30.00", "40.00");
        Produto outraPizza = pizza("Margherita", "30.00", "40.00");

        assertThatThrownBy(() -> ItemPedido.pizza(List.of(calabresa), outraPizza, TamanhoPizza.MEDIA, 1, null))
                .isInstanceOf(ProdutoInvalidoException.class)
                .hasMessage(ItemPedido.MENSAGEM_BORDA_INVALIDA);
    }

    private static Produto pizza(String nome, String media, String grande) {
        return Produto.criar(nome, null, new Precos(null, new BigDecimal(media), new BigDecimal(grande)),
                Produto.CATEGORIA_PIZZA_SALGADA, true);
    }

    private static Produto pizzaDoce(String nome, String media, String grande) {
        return Produto.criar(nome, null, new Precos(null, new BigDecimal(media), new BigDecimal(grande)),
                Produto.CATEGORIA_PIZZA_DOCE, true);
    }

    private static Produto borda(String nome, String preco) {
        return Produto.criar(nome, null, new Precos(new BigDecimal(preco), null, null), Produto.CATEGORIA_BORDAS, true);
    }
}
