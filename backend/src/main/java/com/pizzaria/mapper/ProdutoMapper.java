package com.pizzaria.mapper;

import com.pizzaria.dto.response.ProdutoResponse;
import com.pizzaria.entity.Produto;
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
                produto.getCriadoEm());
    }
}
