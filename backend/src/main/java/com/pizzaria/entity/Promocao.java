package com.pizzaria.entity;

import com.pizzaria.exception.ProdutoInvalidoException;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * Promoção do delivery: um ou mais itens do cardápio por um preço fechado.
 * Com um item só é um "desconto em item"; com vários, um combo. Só aparece para o cliente quando ativa.
 */
@Entity
@Table(name = "promocoes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Promocao {

    public static final String MENSAGEM_SEM_ITENS = "A promocao precisa de pelo menos um item";

    @Id
    private UUID id;

    @Column(nullable = false)
    private String nome;

    private String descricao;

    @Column(nullable = false)
    private BigDecimal preco;

    @Column(nullable = false)
    private boolean ativa;

    @Column(name = "criada_em", nullable = false)
    private OffsetDateTime criadaEm;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "promocao_itens", joinColumns = @JoinColumn(name = "promocao_id"))
    @OrderColumn(name = "posicao")
    private List<ItemPromocao> itens = new ArrayList<>();

    public static Promocao criar(String nome, String descricao, BigDecimal preco, List<ItemPromocao> itens) {
        Promocao promocao = new Promocao();
        promocao.id = UUID.randomUUID();
        promocao.criadaEm = OffsetDateTime.now();
        promocao.ativa = false;
        promocao.atualizar(nome, descricao, preco, itens);
        return promocao;
    }

    public void atualizar(String nome, String descricao, BigDecimal preco, List<ItemPromocao> itens) {
        if (itens == null || itens.isEmpty()) {
            throw new ProdutoInvalidoException(MENSAGEM_SEM_ITENS);
        }
        this.nome = nome.trim();
        this.descricao = descricao == null || descricao.isBlank() ? null : descricao.trim();
        this.preco = preco;
        this.itens.clear();
        this.itens.addAll(itens);
    }

    public void alterarAtiva(boolean ativa) {
        this.ativa = ativa;
    }
}
