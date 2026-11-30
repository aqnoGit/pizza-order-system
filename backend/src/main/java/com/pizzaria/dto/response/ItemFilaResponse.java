package com.pizzaria.dto.response;

import com.pizzaria.entity.TamanhoPizza;
import java.util.List;
import java.util.UUID;

public record ItemFilaResponse(UUID produtoId, String nomeProduto, int quantidade, String observacao,
        TamanhoPizza tamanho, List<String> sabores, String borda, String categoria) {
}
