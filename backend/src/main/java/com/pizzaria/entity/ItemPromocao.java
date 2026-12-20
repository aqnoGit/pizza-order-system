package com.pizzaria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * Um item de uma promoção: um produto certo ou uma categoria inteira (o cliente escolhe o sabor),
 * o tamanho (só pizzas) e quantos vêm.
 */
@Embeddable
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ItemPromocao {

    @Column(name = "produto_id")
    private UUID produtoId;

    /** Preenchida no lugar do produto quando o sabor fica à escolha do cliente. */
    private String categoria;

    @Enumerated(EnumType.STRING)
    private TamanhoPizza tamanho;

    @Column(nullable = false)
    private int quantidade;

    public ItemPromocao(UUID produtoId, TamanhoPizza tamanho, int quantidade) {
        this(produtoId, null, tamanho, quantidade);
    }

    private ItemPromocao(UUID produtoId, String categoria, TamanhoPizza tamanho, int quantidade) {
        this.produtoId = produtoId;
        this.categoria = categoria;
        this.tamanho = tamanho;
        this.quantidade = quantidade;
    }

    public static ItemPromocao generico(String categoria, TamanhoPizza tamanho, int quantidade) {
        return new ItemPromocao(null, categoria, tamanho, quantidade);
    }

    public boolean ehGenerico() {
        return produtoId == null;
    }
}
