package com.pizzaria.service;

import com.pizzaria.dto.response.EntregasPedidoResponse;
import com.pizzaria.dto.response.EntregasPedidoResponse.ItemEntrega;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.OrigemPedido;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.StatusPedido;
import com.pizzaria.entity.TamanhoPizza;
import com.pizzaria.entity.Usuario;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.PedidoRepository;
import com.pizzaria.repository.ProdutoRepository;
import com.pizzaria.repository.UsuarioRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EntregasService {

    private static final List<StatusPedido> PRONTOS_PARA_ENTREGAR = List.of(StatusPedido.PRONTO);

    private final PedidoRepository pedidoRepository;
    private final ComandaRepository comandaRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProdutoRepository produtoRepository;

    @Transactional(readOnly = true)
    public List<EntregasPedidoResponse> listarParaEntrega() {
        List<Pedido> pedidos = pedidoRepository.findByStatusInOrderByRegistradoEmAsc(PRONTOS_PARA_ENTREGAR).stream()
                .filter(pedido -> pedido.getOrigem() == OrigemPedido.ENTREGA)
                .toList();
        if (pedidos.isEmpty()) {
            return List.of();
        }
        Map<UUID, Comanda> comandas = comandaRepository.findAllById(pedidos.stream()
                        .map(Pedido::getComandaId).filter(Objects::nonNull).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Comanda::getId, comanda -> comanda));
        Map<UUID, Usuario> clientes = usuarioRepository.findAllById(comandas.values().stream()
                        .map(Comanda::getClienteId).filter(Objects::nonNull).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Usuario::getId, usuario -> usuario));
        Map<UUID, Produto> produtos = produtosDos(pedidos);

        return pedidos.stream()
                .map(pedido -> paraResponse(pedido, comandas.get(pedido.getComandaId()), clientes, produtos))
                .toList();
    }

    private EntregasPedidoResponse paraResponse(Pedido pedido, Comanda comanda, Map<UUID, Usuario> clientes,
            Map<UUID, Produto> produtos) {
        Map<UUID, String> nomes = produtos.values().stream().collect(Collectors.toMap(Produto::getId, Produto::getNome));
        Usuario cliente = comanda == null || comanda.getClienteId() == null ? null : clientes.get(comanda.getClienteId());
        List<ItemEntrega> pizzas = new ArrayList<>();
        List<ItemEntrega> outros = new ArrayList<>();
        for (ItemPedido item : pedido.getItens()) {
            if (item.getTamanho() != null) {
                pizzas.add(descreverPizza(item, nomes));
            } else {
                Produto produto = produtos.get(item.getProdutoId());
                outros.add(descreverOutro(item, nomes, produto, ehBebida(produto)));
            }
        }
        BigDecimal taxa = comanda == null ? BigDecimal.ZERO : comanda.getTaxaEntrega();
        return new EntregasPedidoResponse(pedido.getId(),
                cliente == null ? null : cliente.getNomeCompleto(),
                cliente == null ? null : cliente.getTelefone(),
                comanda == null ? null : comanda.getEndereco(),
                comanda == null ? null : comanda.getFormaPagamento(),
                comanda == null ? null : comanda.getObservacao(),
                pizzas, outros, pedido.getValorTotal().add(taxa), comanda != null && comanda.getEndereco() == null,
                contarPizzas(pedido, TamanhoPizza.MEDIA), contarPizzas(pedido, TamanhoPizza.GRANDE),
                pedido.getPagamentoConfirmadoEm() != null, comanda == null ? null : comanda.getTrocoPara(),
                pedido.getObservacaoPagamento(), pedido.getFinalizadoEm(), comanda != null && comanda.isCartaoNaEntrega());
    }

    private static int contarPizzas(Pedido pedido, TamanhoPizza tamanho) {
        return pedido.getItens().stream().filter(item -> item.getTamanho() == tamanho)
                .mapToInt(ItemPedido::getQuantidade).sum();
    }

    private ItemEntrega descreverPizza(ItemPedido item, Map<UUID, String> nomes) {
        String sabores = item.getSaboresIds().stream().map(id -> nomes.getOrDefault(id, "Sabor"))
                .collect(Collectors.joining(" + "));
        String tamanho = item.getTamanho().name().equals("GRANDE") ? "G" : "M";
        String descricao = item.getQuantidade() + "x " + tamanho + " · " + sabores;
        if (item.getBordaId() != null) {
            descricao += " · Borda " + nomes.getOrDefault(item.getBordaId(), "");
        }
        return new ItemEntrega(descricao, observacaoDo(item), false);
    }

    private ItemEntrega descreverOutro(ItemPedido item, Map<UUID, String> nomes, Produto produto, boolean bebida) {
        String nome = nomes.getOrDefault(item.getProdutoId(), "Item");
        return new ItemEntrega(item.getQuantidade() + "x " + nomeComCategoria(nome, produto), observacaoDo(item), bebida);
    }

    /** O calzone é cadastrado só com o sabor ("Calpira"); para a equipe ele vira "Calzone Calpira". */
    static String nomeComCategoria(String nome, Produto produto) {
        boolean ehCalzone = produto != null && produto.getCategoria() != null
                && produto.getCategoria().toLowerCase().contains("calzone");
        return ehCalzone && !nome.trim().toLowerCase().startsWith("calzone") ? "Calzone " + nome : nome;
    }

    private static boolean ehBebida(Produto produto) {
        return produto != null && produto.getCategoria() != null
                && produto.getCategoria().toLowerCase().contains("bebida");
    }

    private static String observacaoDo(ItemPedido item) {
        return item.getObservacao() == null || item.getObservacao().isBlank() ? null : item.getObservacao();
    }

    private Map<UUID, Produto> produtosDos(List<Pedido> pedidos) {
        Set<UUID> ids = pedidos.stream().flatMap(pedido -> pedido.getItens().stream()).flatMap(item -> {
            List<UUID> todos = new ArrayList<>(item.getSaboresIds());
            todos.add(item.getProdutoId());
            if (item.getBordaId() != null) {
                todos.add(item.getBordaId());
            }
            return todos.stream();
        }).collect(Collectors.toSet());
        return produtoRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Produto::getId, produto -> produto, (primeiro, segundo) -> primeiro));
    }
}
