package com.pizzaria.mapper;

import com.pizzaria.dto.response.ProdutoResponse;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.TamanhoPizza;
import com.pizzaria.entity.ValorEmPontos;
import org.springframework.stereotype.Component;

@Component
public class ProdutoMapper {

    public ProdutoResponse paraResponse(Produto produto) {
        return new ProdutoResponse(
                produto.getId(),
                produto.getNome(),
                produto.getDescricao(),
                produto.getPreco(),
                produto.getPrecoMedia(),
                produto.getPrecoGrande(),
                produto.getCategoria(),
                produto.isDisponivel(),
                produto.getCriadoEm(),
                produto.isCardapioDePontos(),
                produto.isCardapioDePontos() ? ValorEmPontos.de(produto.getPreco()) : null,
                produto.isCardapioDePontos() ? ValorEmPontos.daPizza(produto.getPrecoMedia(), TamanhoPizza.MEDIA) : null,
                produto.isCardapioDePontos() ? ValorEmPontos.daPizza(produto.getPrecoGrande(), TamanhoPizza.GRANDE) : null,
                produto.isCardapioDePontos() && produto.getPrecoGrande() != null
                        ? ValorEmPontos.DINHEIRO_NA_GRANDE : null);
    }
}
