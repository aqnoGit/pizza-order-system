package com.pizzaria.service;

import com.pizzaria.dto.response.PedidoFilaResponse;
import com.pizzaria.dto.response.PedidoHistoricoResponse;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.Mesa;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.StatusPedido;
import com.pizzaria.mapper.PedidoFilaMapper;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.MesaRepository;
import com.pizzaria.repository.PedidoRepository;
import com.pizzaria.repository.ProdutoRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FilaPedidosService {

    private static final List<StatusPedido> STATUS_NA_FILA =
            List.of(StatusPedido.REGISTRADO, StatusPedido.EM_PREPARO, StatusPedido.NO_FORNO);

    private final PedidoRepository pedidoRepository;
    private final ComandaRepository comandaRepository;
    private final MesaRepository mesaRepository;
    private final ProdutoRepository produtoRepository;
    private final PedidoFilaMapper pedidoFilaMapper;

    @Transactional(readOnly = true)
    public List<PedidoFilaResponse> listarFila() {
        List<Pedido> pedidos = pedidoRepository.findByStatusInOrderByRegistradoEmAsc(STATUS_NA_FILA);
        Map<UUID, Integer> numerosDasMesasPorComanda = numerosDasMesasPorComanda(pedidos);
        Map<UUID, String> nomesDosProdutos = nomesDosProdutos(pedidos);
        return pedidos.stream()
                .map(pedido -> pedidoFilaMapper.paraResponse(pedido,
                        numerosDasMesasPorComanda.get(pedido.getComandaId()), nomesDosProdutos))
                .toList();
    }

    @Transactional(readOnly = true)
    public PedidoFilaResponse paraFila(Pedido pedido) {
        List<Pedido> pedidos = List.of(pedido);
        Integer numeroDaMesa = numerosDasMesasPorComanda(pedidos).get(pedido.getComandaId());
        return pedidoFilaMapper.paraResponse(pedido, numeroDaMesa, nomesDosProdutos(pedidos));
    }

    @Transactional(readOnly = true)
    public List<PedidoHistoricoResponse> listarHistorico() {
        List<Pedido> pedidos = pedidoRepository.findAll(Sort.by(Sort.Direction.DESC, "registradoEm"));
        Map<UUID, Integer> numerosDasMesasPorComanda = numerosDasMesasPorComanda(pedidos);
        Map<UUID, String> nomesDosProdutos = nomesDosProdutos(pedidos);
        return pedidos.stream()
                .map(pedido -> new PedidoHistoricoResponse(pedido.getId(), pedido.getRegistradoEm(),
                        numerosDasMesasPorComanda.get(pedido.getComandaId()), pedido.getStatus(),
                        pedido.getValorTotal(), DescricaoPedido.descrever(pedido, nomesDosProdutos)))
                .toList();
    }

    private Map<UUID, Integer> numerosDasMesasPorComanda(List<Pedido> pedidos) {
        Set<UUID> comandaIds = pedidos.stream().map(Pedido::getComandaId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
        List<Comanda> comandas = comandaRepository.findAllById(comandaIds);
        Map<UUID, Integer> numerosPorMesa = mesaRepository
                .findAllById(comandas.stream().map(Comanda::getMesaId).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(Mesa::getId, Mesa::getNumero));
        return comandas.stream().filter(comanda -> numerosPorMesa.containsKey(comanda.getMesaId()))
                .collect(Collectors.toMap(Comanda::getId, comanda -> numerosPorMesa.get(comanda.getMesaId())));
    }

    private Map<UUID, String> nomesDosProdutos(List<Pedido> pedidos) {
        Set<UUID> produtoIds = pedidos.stream().flatMap(pedido -> pedido.getItens().stream())
                .flatMap(item -> item.produtosEnvolvidos().stream()).collect(Collectors.toSet());
        return produtoRepository.findAllById(produtoIds).stream()
                .collect(Collectors.toMap(Produto::getId, Produto::getNome, (primeiro, segundo) -> primeiro));
    }
}
