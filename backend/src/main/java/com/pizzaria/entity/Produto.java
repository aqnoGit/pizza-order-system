package com.pizzaria.entity;

import com.pizzaria.exception.ProdutoInvalidoException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "produtos")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Produto {

    public static final String CATEGORIA_PIZZA_SALGADA = "Pizza salgada";

    public static final String CATEGORIA_PIZZA_DOCE = "Pizza doce";

    public static final String CATEGORIA_BORDAS = "Bordas Recheadas";

    public static final String CATEGORIA_CALZONE = "Calzone";

    public static final String CATEGORIA_BEBIDAS = "Bebidas";

    public static final String MENSAGEM_PRECO_OBRIGATORIO = "Informe o preco do produto";

    public static final String MENSAGEM_PRECO_PIZZA_OBRIGATORIO = "Pizzas precisam de preco media e grande";

    public static final String MENSAGEM_TAMANHO_OBRIGATORIO = "Informe o tamanho da pizza";

    @Id
    private UUID id;

    @Column(nullable = false)
    private String nome;

    private String descricao;

    private BigDecimal preco;

    @Column(name = "preco_media")
    private BigDecimal precoMedia;

    @Column(name = "preco_grande")
    private BigDecimal precoGrande;

    @Column(nullable = false)
    private String categoria;

    @Column(nullable = false)
    private boolean disponivel;

    /** Aparece no cardápio de pontos do delivery (o cliente pode trocar por pontos). */
    @Column(name = "cardapio_de_pontos", nullable = false)
    private boolean cardapioDePontos;

    /** Quando foi cadastrado; nulo para os produtos de antes desse controle. */
    @Column(name = "criado_em")
    private OffsetDateTime criadoEm;

    public Produto(UUID id, String nome, String descricao, BigDecimal preco, String categoria, boolean disponivel) {
        this(id, nome, descricao, new Precos(preco, null, null), categoria, disponivel);
    }

    private Produto(UUID id, String nome, String descricao, Precos precos, String categoria, boolean disponivel) {
        this.id = id;
        this.nome = nome;
        this.descricao = descricao;
        this.categoria = categoria;
        this.disponivel = disponivel;
        aplicarPrecos(precos);
    }

    public static Produto criar(String nome, String descricao, Precos precos, String categoria, boolean disponivel) {
        Produto produto = new Produto(UUID.randomUUID(), nome, descricao, precos, categoria, disponivel);
        produto.criadoEm = OffsetDateTime.now();
        return produto;
    }

    public void atualizar(String nome, String descricao, Precos precos, String categoria, boolean disponivel) {
        this.nome = nome;
        this.descricao = descricao;
        this.categoria = categoria;
        this.disponivel = disponivel;
        aplicarPrecos(precos);
    }

    public void alterarDisponibilidade(boolean disponivel) {
        this.disponivel = disponivel;
    }

    public void colocarNoCardapioDePontos(boolean cardapioDePontos) {
        this.cardapioDePontos = cardapioDePontos;
    }

    public boolean ehPizza() {
        return CATEGORIA_PIZZA_SALGADA.equals(categoria) || CATEGORIA_PIZZA_DOCE.equals(categoria);
    }

    public boolean ehCalzone() {
        return CATEGORIA_CALZONE.equals(categoria);
    }

    public boolean ehBebida() {
        return CATEGORIA_BEBIDAS.equals(categoria);
    }

    public boolean ehBorda() {
        return CATEGORIA_BORDAS.equals(categoria);
    }

    public BigDecimal precoPara(TamanhoPizza tamanho) {
        if (!ehPizza()) {
            return preco;
        }
        if (tamanho == null) {
            throw new ProdutoInvalidoException(MENSAGEM_TAMANHO_OBRIGATORIO);
        }
        return tamanho == TamanhoPizza.GRANDE ? precoGrande : precoMedia;
    }

    private void aplicarPrecos(Precos precos) {
        if (ehPizza()) {
            if (precos.media() == null || precos.grande() == null) {
                throw new ProdutoInvalidoException(MENSAGEM_PRECO_PIZZA_OBRIGATORIO);
            }
            this.preco = null;
            this.precoMedia = precos.media();
            this.precoGrande = precos.grande();
        } else {
            if (precos.unitario() == null) {
                throw new ProdutoInvalidoException(MENSAGEM_PRECO_OBRIGATORIO);
            }
            this.preco = precos.unitario();
            this.precoMedia = null;
            this.precoGrande = null;
        }
    }
}
