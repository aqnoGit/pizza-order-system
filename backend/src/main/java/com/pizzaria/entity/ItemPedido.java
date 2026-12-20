package com.pizzaria.entity;

import com.pizzaria.exception.ProdutoInvalidoException;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "itens_pedido")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ItemPedido {

    public static final int MAXIMO_SABORES = 2;

    public static final String MENSAGEM_SABORES_INVALIDOS = "Pizza precisa de 1 ou 2 sabores";

    public static final String MENSAGEM_SABOR_NAO_E_PIZZA = "Sabor precisa ser uma pizza";

    public static final String MENSAGEM_SABORES_REPETIDOS = "Sabores nao podem se repetir";

    public static final String MENSAGEM_BORDA_INVALIDA = "Produto selecionado nao e uma borda";

    public static final String MENSAGEM_BORDA_SOMENTE_PIZZA = "Borda so pode ser adicionada a uma pizza";

    @Id
    private UUID id;

    @Column(name = "produto_id", nullable = false)
    private UUID produtoId;

    @Column(nullable = false)
    private int quantidade;

    @Column(name = "preco_unitario", nullable = false)
    private BigDecimal precoUnitario;

    private String observacao;

    @Enumerated(EnumType.STRING)
    private TamanhoPizza tamanho;

    @ElementCollection
    @CollectionTable(name = "item_pedido_sabores", joinColumns = @JoinColumn(name = "item_pedido_id"))
    @OrderColumn(name = "posicao")
    @Column(name = "produto_id", nullable = false)
    private List<UUID> saboresIds = new ArrayList<>();

    @Column(name = "borda_id")
    private UUID bordaId;

    /** Promoção de onde o item veio (o preço dele é a parte da promoção que coube a ele). */
    @Column(name = "promocao_id")
    private UUID promocaoId;

    /** Nome da promoção na hora do pedido, para continuar aparecendo mesmo se ela mudar depois. */
    @Column(name = "promocao_nome")
    private String promocaoNome;

    private ItemPedido(UUID id, UUID produtoId, int quantidade, BigDecimal precoUnitario, String observacao,
            TamanhoPizza tamanho, List<UUID> saboresIds, UUID bordaId) {
        this.id = id;
        this.produtoId = produtoId;
        this.quantidade = quantidade;
        this.precoUnitario = precoUnitario;
        this.observacao = observacao;
        this.tamanho = tamanho;
        this.saboresIds = new ArrayList<>(saboresIds);
        this.bordaId = bordaId;
    }

    public static ItemPedido de(Produto produto, int quantidade) {
        return de(produto, quantidade, null, null);
    }

    public static ItemPedido de(Produto produto, int quantidade, String observacao) {
        return de(produto, quantidade, observacao, null);
    }

    public static ItemPedido de(Produto produto, int quantidade, String observacao, TamanhoPizza tamanho) {
        return new ItemPedido(UUID.randomUUID(), produto.getId(), quantidade, produto.precoPara(tamanho), observacao,
                tamanho, List.of(), null);
    }

    public static ItemPedido pizza(List<Produto> sabores, Produto borda, TamanhoPizza tamanho, int quantidade,
            String observacao) {
        validarSabores(sabores);
        validarBorda(borda);
        BigDecimal precoDoSabor = sabores.stream().map(sabor -> sabor.precoPara(tamanho))
                .max(Comparator.naturalOrder()).orElseThrow();
        BigDecimal precoDaBorda = borda == null ? BigDecimal.ZERO : borda.precoPara(null);
        return new ItemPedido(UUID.randomUUID(), sabores.get(0).getId(), quantidade, precoDoSabor.add(precoDaBorda),
                observacao, tamanho, sabores.stream().map(Produto::getId).toList(),
                borda == null ? null : borda.getId());
    }

    /** Cópia deste item como parte de uma promoção, com outra quantidade e o preço que coube a ele. */
    public ItemPedido comoParteDaPromocao(int quantidade, BigDecimal precoUnitario, UUID promocaoId,
            String promocaoNome) {
        ItemPedido parte = new ItemPedido(UUID.randomUUID(), produtoId, quantidade, precoUnitario, observacao, tamanho,
                saboresIds, bordaId);
        parte.promocaoId = promocaoId;
        parte.promocaoNome = promocaoNome;
        return parte;
    }

    public BigDecimal subtotal() {
        return precoUnitario.multiply(BigDecimal.valueOf(quantidade));
    }

    public Set<UUID> produtosEnvolvidos() {
        Set<UUID> ids = new HashSet<>(saboresIds);
        ids.add(produtoId);
        if (bordaId != null) {
            ids.add(bordaId);
        }
        return ids;
    }

    private static void validarSabores(List<Produto> sabores) {
        if (sabores == null || sabores.isEmpty() || sabores.size() > MAXIMO_SABORES) {
            throw new ProdutoInvalidoException(MENSAGEM_SABORES_INVALIDOS);
        }
        if (sabores.stream().anyMatch(sabor -> !sabor.ehPizza())) {
            throw new ProdutoInvalidoException(MENSAGEM_SABOR_NAO_E_PIZZA);
        }
        if (sabores.stream().map(Produto::getId).distinct().count() != sabores.size()) {
            throw new ProdutoInvalidoException(MENSAGEM_SABORES_REPETIDOS);
        }
    }

    private static void validarBorda(Produto borda) {
        if (borda != null && !borda.ehBorda()) {
            throw new ProdutoInvalidoException(MENSAGEM_BORDA_INVALIDA);
        }
    }
}
