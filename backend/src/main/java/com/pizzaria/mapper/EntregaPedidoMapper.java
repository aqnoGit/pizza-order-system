package com.pizzaria.mapper;

import com.pizzaria.dto.response.EntregaPedidoResponse;
import com.pizzaria.dto.response.EntregaPedidoResponse.ItemEntregaResponse;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.PontosMovimento;
import com.pizzaria.entity.StatusPedido;
import com.pizzaria.entity.TipoMovimentoPontos;
import com.pizzaria.repository.PontosMovimentoRepository;
import com.pizzaria.repository.ProdutoRepository;
import com.pizzaria.service.PontosService;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class EntregaPedidoMapper {

    private final ProdutoRepository produtoRepository;
    private final PontosMovimentoRepository pontosMovimentoRepository;
    private final PontosService pontosService;

    public EntregaPedidoResponse paraResponse(Comanda comanda, Pedido pedido) {
        Set<UUID> produtoIds = pedido.getItens().stream().map(ItemPedido::getProdutoId).collect(Collectors.toSet());
        Map<UUID, Produto> produtos = produtoRepository.findAllById(produtoIds).stream()
                .collect(Collectors.toMap(Produto::getId, produto -> produto, (primeiro, segundo) -> primeiro));
        List<ItemEntregaResponse> itens = pedido.getItens().stream()
                .map(item -> paraItem(item, produtos.get(item.getProdutoId())))
                .toList();
        BigDecimal subtotal = pedido.getValorTotal();
        return new EntregaPedidoResponse(pedido.getId(), pedido.getRegistradoEm(), statusDoCliente(pedido.getStatus()),
                itens, comanda.getEndereco(), comanda.getFormaPagamento(), comanda.getObservacao(), subtotal,
                comanda.getTaxaEntrega(), subtotal.add(comanda.getTaxaEntrega()), comanda.getEndereco() == null,
                pedido.getInicioPreparo(), pedido.getFinalizadoEm(), pedido.getEntregueEm(),
                pedido.getPagamentoConfirmadoEm(), comanda.getTrocoPara(), comanda.isCartaoNaEntrega(),
                pedido.getCanceladoEm(), pedido.pontosUsados(),
                pontosService.pontosQueRende(comanda.getClienteId(), pedido),
                pontosMovimentoRepository.findByPedidoIdAndTipo(pedido.getId(), TipoMovimentoPontos.GANHO)
                        .map(PontosMovimento::getPontos).orElse(null));
    }

    private ItemEntregaResponse paraItem(ItemPedido item, Produto produto) {
        return new ItemEntregaResponse(produto == null ? "Item" : produto.getNome(), item.getQuantidade(),
                item.subtotal(), item.getTamanho() == null ? null : item.getTamanho().name(),
                produto == null ? null : produto.getCategoria(), item.getProdutoId(),
                List.copyOf(item.getSaboresIds()), item.getBordaId(), item.getObservacao(), item.getPromocaoId(),
                item.getPromocaoNome(), item.getPontos(), item.getPontosBorda());
    }

    private static String statusDoCliente(StatusPedido status) {
        return switch (status) {
            case AGUARDANDO_PAGAMENTO -> "AGUARDANDO_PAGAMENTO";
            case REGISTRADO -> "RECEBIDO";
            case EM_PREPARO, NO_FORNO -> "EM_PREPARO";
            case PRONTO -> "SAIU_PARA_ENTREGA";
            case ENTREGUE -> "ENTREGUE";
            case CANCELADO -> "CANCELADO";
        };
    }
}
