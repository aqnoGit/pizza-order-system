package com.pizzaria.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.pizzaria.dto.request.ProdutoRequest;
import com.pizzaria.dto.response.ProdutoResponse;
import com.pizzaria.entity.Precos;
import com.pizzaria.entity.Produto;
import com.pizzaria.exception.ProdutoInvalidoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.ProdutoMapper;
import com.pizzaria.repository.ProdutoRepository;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProdutoServiceTest {

    @Mock
    private ProdutoRepository produtoRepository;

    @Spy
    private ProdutoMapper produtoMapper = new ProdutoMapper();

    @InjectMocks
    private ProdutoService produtoService;

    @Test
    void criaPizzaComPrecoPorTamanho() {
        when(produtoRepository.save(any(Produto.class))).thenAnswer(chamada -> chamada.getArgument(0));
        ProdutoRequest requisicao = new ProdutoRequest("Margherita", "Molho da casa", "Pizza salgada",
                null, new BigDecimal("62.00"), new BigDecimal("78.00"), true);

        ProdutoResponse resposta = produtoService.criar(requisicao);

        assertThat(resposta.nome()).isEqualTo("Margherita");
        assertThat(resposta.precoMedia()).isEqualByComparingTo("62.00");
        assertThat(resposta.precoGrande()).isEqualByComparingTo("78.00");
        assertThat(resposta.preco()).isNull();
        assertThat(resposta.disponivel()).isTrue();
        assertThat(resposta.criadoEm()).isNotNull();
    }

    @Test
    void criaProdutoDeCategoriaSemTamanhoComPrecoUnico() {
        when(produtoRepository.save(any(Produto.class))).thenAnswer(chamada -> chamada.getArgument(0));
        ProdutoRequest requisicao = new ProdutoRequest("Refrigerante", null, "Bebidas",
                new BigDecimal("8.00"), null, null, true);

        ProdutoResponse resposta = produtoService.criar(requisicao);

        assertThat(resposta.preco()).isEqualByComparingTo("8.00");
        assertThat(resposta.precoMedia()).isNull();
    }

    @Test
    void pizzaSemPrecoGrandeFalha() {
        ProdutoRequest requisicao = new ProdutoRequest("Margherita", null, "Pizza salgada",
                null, new BigDecimal("62.00"), null, true);

        assertThatThrownBy(() -> produtoService.criar(requisicao))
                .isInstanceOf(ProdutoInvalidoException.class)
                .hasMessage(Produto.MENSAGEM_PRECO_PIZZA_OBRIGATORIO);
    }

    @Test
    void alteraDisponibilidadeDeProdutoExistente() {
        Produto produto = Produto.criar("Refrigerante", null, new Precos(BigDecimal.TEN, null, null), "Bebidas", true);
        when(produtoRepository.findById(produto.getId())).thenReturn(Optional.of(produto));

        ProdutoResponse resposta = produtoService.alterarDisponibilidade(produto.getId(), false);

        assertThat(resposta.disponivel()).isFalse();
    }

    @Test
    void produtoInexistenteFalha() {
        UUID id = UUID.randomUUID();
        when(produtoRepository.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> produtoService.alterarDisponibilidade(id, true))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage(ProdutoService.MENSAGEM_PRODUTO_NAO_ENCONTRADO);
    }
}
