package com.pizzaria.service;

import com.pizzaria.dto.request.ProdutoRequest;
import com.pizzaria.dto.response.ProdutoResponse;
import com.pizzaria.entity.Precos;
import com.pizzaria.entity.Produto;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.ProdutoMapper;
import com.pizzaria.repository.ProdutoRepository;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProdutoService {

    public static final String MENSAGEM_PRODUTO_NAO_ENCONTRADO = "Produto nao encontrado";

    private final ProdutoRepository produtoRepository;
    private final ProdutoMapper produtoMapper;

    @Transactional(readOnly = true)
    public List<ProdutoResponse> listar() {
        return produtoRepository.findAll().stream()
                .map(produtoMapper::paraResponse)
                .toList();
    }

    @Transactional
    public ProdutoResponse criar(ProdutoRequest requisicao) {
        Produto produto = produtoRepository.save(Produto.criar(
                requisicao.nome(),
                requisicao.descricao(),
                precosDe(requisicao),
                requisicao.categoria(),
                requisicao.disponivel()));
        produto.colocarNoCardapioDePontos(Boolean.TRUE.equals(requisicao.cardapioDePontos()));
        return produtoMapper.paraResponse(produto);
    }

    @Transactional
    public ProdutoResponse atualizar(UUID id, ProdutoRequest requisicao) {
        Produto produto = buscar(id);
        produto.atualizar(
                requisicao.nome(),
                requisicao.descricao(),
                precosDe(requisicao),
                requisicao.categoria(),
                requisicao.disponivel());
        if (requisicao.cardapioDePontos() != null) {
            produto.colocarNoCardapioDePontos(requisicao.cardapioDePontos());
        }
        return produtoMapper.paraResponse(produto);
    }

    @Transactional
    public ProdutoResponse alterarDisponibilidade(UUID id, boolean disponivel) {
        Produto produto = buscar(id);
        produto.alterarDisponibilidade(disponivel);
        return produtoMapper.paraResponse(produto);
    }

    private Precos precosDe(ProdutoRequest requisicao) {
        return new Precos(requisicao.preco(), requisicao.precoMedia(), requisicao.precoGrande());
    }

    private Produto buscar(UUID id) {
        return produtoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_PRODUTO_NAO_ENCONTRADO));
    }
}
