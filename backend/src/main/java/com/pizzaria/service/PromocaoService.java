package com.pizzaria.service;

import com.pizzaria.dto.request.PromocaoPedidoRequest;
import com.pizzaria.dto.request.PromocaoRequest;
import com.pizzaria.dto.response.PromocaoResponse;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.ItemPromocao;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.Promocao;
import com.pizzaria.entity.TamanhoPizza;
import com.pizzaria.exception.ProdutoIndisponivelException;
import com.pizzaria.exception.ProdutoInvalidoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.repository.ProdutoRepository;
import com.pizzaria.repository.PromocaoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PromocaoService {

    public static final String MENSAGEM_PROMOCAO_NAO_ENCONTRADA = "Promocao nao encontrada";
    public static final String MENSAGEM_PROMOCAO_INDISPONIVEL = "Esta promocao nao esta mais disponivel";
    public static final String MENSAGEM_ITEM_NAO_ENCONTRADO = "Um dos itens da promocao nao existe no cardapio";
    public static final String MENSAGEM_TAMANHO_SO_PIZZA = "Tamanho so vale para pizzas";
    public static final String MENSAGEM_BORDA_NA_PROMOCAO = "Bordas nao podem ser itens de promocao";
    public static final String MENSAGEM_CATEGORIA_VAZIA = "Nao ha produtos nessa categoria do cardapio";
    public static final String MENSAGEM_ESCOLHA_INVALIDA = "Escolha os sabores de todos os itens da promocao";

    private final PromocaoRepository repository;
    private final ProdutoRepository produtoRepository;

    @Transactional(readOnly = true)
    public List<PromocaoResponse> listar() {
        return paraResponses(repository.findAllByOrderByCriadaEmDesc());
    }

    /** As promoções que o cliente vê: ativas e com todos os itens no cardápio. */
    @Transactional(readOnly = true)
    public List<PromocaoResponse> listarAtivas() {
        return paraResponses(repository.findByAtivaTrueOrderByCriadaEmDesc()).stream()
                .filter(PromocaoResponse::disponivel).toList();
    }

    @Transactional
    public PromocaoResponse criar(PromocaoRequest requisicao) {
        Promocao promocao = Promocao.criar(requisicao.nome(), requisicao.descricao(), requisicao.preco(),
                itensValidos(requisicao.itens()));
        return paraResponses(List.of(repository.save(promocao))).get(0);
    }

    @Transactional
    public PromocaoResponse atualizar(UUID id, PromocaoRequest requisicao) {
        Promocao promocao = buscar(id);
        promocao.atualizar(requisicao.nome(), requisicao.descricao(), requisicao.preco(),
                itensValidos(requisicao.itens()));
        return paraResponses(List.of(promocao)).get(0);
    }

    @Transactional
    public PromocaoResponse alterarAtiva(UUID id, boolean ativa) {
        Promocao promocao = buscar(id);
        promocao.alterarAtiva(ativa);
        return paraResponses(List.of(promocao)).get(0);
    }

    @Transactional
    public void excluir(UUID id) {
        repository.delete(buscar(id));
    }

    /**
     * Itens de pedido das promoções pedidas pelo cliente. Cada item da promoção vira um item normal
     * (a cozinha e o comprovante continuam iguais), e o preço da promoção é repartido entre eles na
     * proporção dos preços do cardápio, centavo por centavo, para a soma bater exatamente.
     */
    @Transactional(readOnly = true)
    public List<ItemPedido> montarItens(List<PromocaoPedidoRequest> pedidas) {
        if (pedidas == null || pedidas.isEmpty()) {
            return List.of();
        }
        List<ItemPedido> itens = new ArrayList<>();
        for (PromocaoPedidoRequest pedida : pedidas) {
            Promocao promocao = buscar(pedida.promocaoId());
            if (!promocao.isAtiva()) {
                throw new ProdutoIndisponivelException(MENSAGEM_PROMOCAO_INDISPONIVEL);
            }
            Map<Integer, List<UUID>> escolhas = pedida.escolhasOuVazio().stream()
                    .collect(Collectors.toMap(PromocaoPedidoRequest.Escolha::posicao,
                            PromocaoPedidoRequest.Escolha::produtoIds, (primeira, segunda) -> segunda));
            Set<UUID> ids = new HashSet<>();
            promocao.getItens().stream().filter(item -> !item.ehGenerico()).forEach(item -> ids.add(item.getProdutoId()));
            escolhas.values().forEach(ids::addAll);
            Map<UUID, Produto> produtos = produtosDe(ids);
            List<ItemPedido> base = new ArrayList<>();
            for (int posicao = 0; posicao < promocao.getItens().size(); posicao++) {
                ItemPromocao item = promocao.getItens().get(posicao);
                if (item.ehGenerico()) {
                    base.addAll(itensEscolhidos(item, escolhas.get(posicao), produtos));
                    continue;
                }
                Produto produto = produtos.get(item.getProdutoId());
                if (produto == null || !produto.isDisponivel()) {
                    throw new ProdutoIndisponivelException(MENSAGEM_PROMOCAO_INDISPONIVEL);
                }
                base.add(itemDe(produto, item.getTamanho(), item.getQuantidade()));
            }
            itens.addAll(repartir(base, promocao, pedida.quantidade()));
        }
        return itens;
    }

    /** Os sabores que o cliente escolheu para um item genérico: um produto por unidade, da categoria certa. */
    private static List<ItemPedido> itensEscolhidos(ItemPromocao item, List<UUID> escolhidos, Map<UUID, Produto> produtos) {
        if (escolhidos == null || escolhidos.size() != item.getQuantidade()) {
            throw new ProdutoInvalidoException(MENSAGEM_ESCOLHA_INVALIDA);
        }
        Map<UUID, Long> porProduto = escolhidos.stream()
                .collect(Collectors.groupingBy(Function.identity(), LinkedHashMap::new, Collectors.counting()));
        List<ItemPedido> itens = new ArrayList<>();
        porProduto.forEach((id, quantidade) -> {
            Produto produto = produtos.get(id);
            if (produto == null || !item.getCategoria().equals(produto.getCategoria())) {
                throw new ProdutoInvalidoException(MENSAGEM_ESCOLHA_INVALIDA);
            }
            if (!produto.isDisponivel()) {
                throw new ProdutoIndisponivelException(MENSAGEM_PROMOCAO_INDISPONIVEL);
            }
            itens.add(itemDe(produto, item.getTamanho(), quantidade.intValue()));
        });
        return itens;
    }

    private static ItemPedido itemDe(Produto produto, TamanhoPizza tamanho, int quantidade) {
        return produto.ehPizza()
                ? ItemPedido.pizza(List.of(produto), null, tamanho, quantidade, null)
                : ItemPedido.de(produto, quantidade);
    }

    /** Reparte o preço de uma unidade da promoção entre as unidades dos itens e multiplica pela quantidade. */
    static List<ItemPedido> repartir(List<ItemPedido> base, Promocao promocao, int vezes) {
        BigDecimal normal = base.stream().map(ItemPedido::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        int totalUnidades = base.stream().mapToInt(ItemPedido::getQuantidade).sum();
        BigDecimal restante = promocao.getPreco();
        int unidadesRestantes = totalUnidades;
        List<ItemPedido> partes = new ArrayList<>();
        for (ItemPedido item : base) {
            BigDecimal precoUnidade = normal.signum() == 0
                    ? promocao.getPreco().divide(BigDecimal.valueOf(totalUnidades), 2, RoundingMode.DOWN)
                    : item.getPrecoUnitario().multiply(promocao.getPreco()).divide(normal, 2, RoundingMode.DOWN);
            int unidadesComPrecoCheio = item.getQuantidade();
            unidadesRestantes -= item.getQuantidade();
            if (unidadesRestantes == 0) {
                // A última unidade da promoção fica com os centavos que sobraram.
                unidadesComPrecoCheio -= 1;
                BigDecimal ultima = restante.subtract(precoUnidade.multiply(BigDecimal.valueOf(unidadesComPrecoCheio)));
                if (unidadesComPrecoCheio > 0) {
                    partes.add(item.comoParteDaPromocao(unidadesComPrecoCheio * vezes, precoUnidade,
                            promocao.getId(), promocao.getNome()));
                }
                partes.add(item.comoParteDaPromocao(vezes, ultima, promocao.getId(), promocao.getNome()));
            } else {
                restante = restante.subtract(precoUnidade.multiply(BigDecimal.valueOf(unidadesComPrecoCheio)));
                partes.add(item.comoParteDaPromocao(unidadesComPrecoCheio * vezes, precoUnidade, promocao.getId(),
                        promocao.getNome()));
            }
        }
        return partes;
    }

    private Promocao buscar(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_PROMOCAO_NAO_ENCONTRADA));
    }

    private List<ItemPromocao> itensValidos(List<PromocaoRequest.Item> itens) {
        Map<UUID, Produto> produtos = produtosDe(itens.stream().map(PromocaoRequest.Item::produtoId)
                .filter(Objects::nonNull).collect(Collectors.toSet()));
        Map<String, List<Produto>> porCategoria = produtosPorCategoria(itens.stream()
                .map(PromocaoRequest.Item::categoria).filter(Objects::nonNull).collect(Collectors.toSet()));
        return itens.stream().map(item -> {
            if (item.produtoId() == null) {
                List<Produto> daCategoria = porCategoria.getOrDefault(item.categoria(), List.of());
                if (daCategoria.isEmpty()) {
                    throw new ProdutoInvalidoException(MENSAGEM_CATEGORIA_VAZIA);
                }
                validarTamanho(daCategoria.get(0), item.tamanho());
                return ItemPromocao.generico(item.categoria(), item.tamanho(), item.quantidade());
            }
            Produto produto = produtos.get(item.produtoId());
            if (produto == null) {
                throw new ProdutoInvalidoException(MENSAGEM_ITEM_NAO_ENCONTRADO);
            }
            validarTamanho(produto, item.tamanho());
            return new ItemPromocao(item.produtoId(), item.tamanho(), item.quantidade());
        }).toList();
    }

    private static void validarTamanho(Produto produto, TamanhoPizza tamanho) {
        if (produto.ehBorda()) {
            throw new ProdutoInvalidoException(MENSAGEM_BORDA_NA_PROMOCAO);
        }
        if (produto.ehPizza() && tamanho == null) {
            throw new ProdutoInvalidoException(Produto.MENSAGEM_TAMANHO_OBRIGATORIO);
        }
        if (!produto.ehPizza() && tamanho != null) {
            throw new ProdutoInvalidoException(MENSAGEM_TAMANHO_SO_PIZZA);
        }
    }

    private Map<String, List<Produto>> produtosPorCategoria(Collection<String> categorias) {
        if (categorias.isEmpty()) {
            return Map.of();
        }
        return produtoRepository.findByCategoriaIn(categorias).stream()
                .collect(Collectors.groupingBy(Produto::getCategoria));
    }

    private Map<UUID, Produto> produtosDe(Collection<UUID> ids) {
        return produtoRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Produto::getId, Function.identity()));
    }

    private List<PromocaoResponse> paraResponses(List<Promocao> promocoes) {
        Set<UUID> ids = promocoes.stream().flatMap(promocao -> promocao.getItens().stream())
                .map(ItemPromocao::getProdutoId).filter(Objects::nonNull).collect(Collectors.toSet());
        Set<String> categorias = promocoes.stream().flatMap(promocao -> promocao.getItens().stream())
                .map(ItemPromocao::getCategoria).filter(Objects::nonNull).collect(Collectors.toSet());
        Map<UUID, Produto> produtos = produtosDe(ids);
        Map<String, List<Produto>> porCategoria = produtosPorCategoria(categorias);
        return promocoes.stream().map(promocao -> paraResponse(promocao, produtos, porCategoria)).toList();
    }

    private static PromocaoResponse paraResponse(Promocao promocao, Map<UUID, Produto> produtos,
            Map<String, List<Produto>> porCategoria) {
        boolean disponivel = true;
        BigDecimal precoNormal = BigDecimal.ZERO;
        List<PromocaoResponse.Item> itens = new ArrayList<>();
        for (ItemPromocao item : promocao.getItens()) {
            BigDecimal unitario;
            if (item.ehGenerico()) {
                // Conta pelo sabor disponível mais barato: o desconto mostrado nunca é maior que o real.
                List<BigDecimal> precos = porCategoria.getOrDefault(item.getCategoria(), List.of()).stream()
                        .filter(Produto::isDisponivel).map(produto -> precoDe(produto, item.getTamanho()))
                        .filter(preco -> preco.signum() > 0).toList();
                if (precos.isEmpty()) {
                    disponivel = false;
                }
                unitario = precos.stream().min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
                itens.add(new PromocaoResponse.Item(null, null, item.getCategoria(),
                        item.getTamanho() == null ? null : item.getTamanho().name(), item.getQuantidade(), unitario, true));
            } else {
                Produto produto = produtos.get(item.getProdutoId());
                if (produto == null || !produto.isDisponivel()) {
                    disponivel = false;
                }
                unitario = produto == null ? BigDecimal.ZERO : precoDe(produto, item.getTamanho());
                itens.add(new PromocaoResponse.Item(item.getProdutoId(), produto == null ? "Item removido" : produto.getNome(),
                        produto == null ? null : produto.getCategoria(),
                        item.getTamanho() == null ? null : item.getTamanho().name(), item.getQuantidade(), unitario, false));
            }
            precoNormal = precoNormal.add(unitario.multiply(BigDecimal.valueOf(item.getQuantidade())));
        }
        return new PromocaoResponse(promocao.getId(), promocao.getNome(), promocao.getDescricao(), promocao.getPreco(),
                precoNormal, promocao.isAtiva(), disponivel, itens);
    }

    private static BigDecimal precoDe(Produto produto, TamanhoPizza tamanho) {
        BigDecimal preco = produto.ehPizza() && tamanho == null ? null : produto.precoPara(tamanho);
        return preco == null ? BigDecimal.ZERO : preco;
    }
}
