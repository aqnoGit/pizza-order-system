package com.pizzaria.service;

import com.pizzaria.dto.response.PagamentoEntregaResponse;
import com.pizzaria.dto.response.StatusEntregaResponse;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.Pedido;
import com.pizzaria.entity.StatusPedido;
import com.pizzaria.entity.Usuario;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.EntregaPedidoMapper;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.PedidoRepository;
import com.pizzaria.repository.UsuarioRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PagamentoEntregaService {

    private final PedidoRepository pedidoRepository;
    private final ComandaRepository comandaRepository;
    private final UsuarioRepository usuarioRepository;
    private final EntregaPedidoMapper entregaPedidoMapper;
    private final FilaPedidosService filaPedidosService;
    private final SimpMessagingTemplate mensageria;
    private final AvisoFilaCozinha avisoFila;
    private final PontosService pontosService;

    @Transactional(readOnly = true)
    public List<PagamentoEntregaResponse> listar() {
        List<Pedido> aguardando = pedidoRepository
                .findByStatusInOrderByRegistradoEmAsc(List.of(StatusPedido.AGUARDANDO_PAGAMENTO));
        List<Pedido> semConfirmacao = pedidoRepository
                .findByPagamentoConfirmadoEmIsNotNullAndConfirmacaoEnviadaEmIsNullAndStatusNotOrderByRegistradoEmAsc(
                        StatusPedido.ENTREGUE);
        return Stream.concat(aguardando.stream(), semConfirmacao.stream()).map(this::paraResponse).toList();
    }

    @Transactional
    public PagamentoEntregaResponse confirmar(UUID pedidoId, String observacao) {
        Pedido pedido = buscarParaAlterar(pedidoId);
        pedido.confirmarPagamento(observacao);
        mensageria.convertAndSend(PedidoService.TOPICO_FILA_PEDIDOS, filaPedidosService.paraFila(pedido));
        mensageria.convertAndSend(PedidoService.TOPICO_ENTREGA_PEDIDO + pedido.getId(),
                new StatusEntregaResponse(pedido.getId(), pedido.getStatus()));
        return paraResponse(pedido);
    }

    @Transactional
    public void cancelar(UUID pedidoId) {
        Pedido pedido = buscarParaAlterar(pedidoId);
        cancelar(pedido, comandaDo(pedido));
    }

    @Transactional
    public void cancelarDoCliente(UUID clienteId, UUID pedidoId) {
        Pedido pedido = buscarParaAlterar(pedidoId);
        Comanda comanda = pedido.getComandaId() == null ? null : comandaDo(pedido);
        if (comanda == null || !clienteId.equals(comanda.getClienteId())) {
            throw new RecursoNaoEncontradoException(EntregaService.MENSAGEM_PEDIDO_NAO_ENCONTRADO);
        }
        cancelar(pedido, comanda);
    }

    private void cancelar(Pedido pedido, Comanda comanda) {
        pedido.cancelar();
        avisoFila.statusMudou(pedido);
        pontosService.estornar(comanda.getClienteId(), pedido);
        comanda.fechar(comanda.getValorTotal(), comanda.getObservacao());
        mensageria.convertAndSend(PedidoService.TOPICO_ENTREGA_PEDIDO + pedido.getId(),
                new StatusEntregaResponse(pedido.getId(), pedido.getStatus()));
    }

    @Transactional
    public void registrarConfirmacaoEnviada(UUID pedidoId) {
        buscar(pedidoId).registrarConfirmacaoEnviada();
    }

    private PagamentoEntregaResponse paraResponse(Pedido pedido) {
        Comanda comanda = comandaDo(pedido);
        Optional<Usuario> cliente = usuarioRepository.findById(comanda.getClienteId());
        return new PagamentoEntregaResponse(entregaPedidoMapper.paraResponse(comanda, pedido),
                cliente.map(Usuario::getNomeCompleto).orElse(null), cliente.map(Usuario::getTelefone).orElse(null),
                !pedido.aguardaPagamento(), pedido.getObservacaoPagamento());
    }

    private Comanda comandaDo(Pedido pedido) {
        return comandaRepository.findById(pedido.getComandaId())
                .orElseThrow(() -> new RecursoNaoEncontradoException(EntregaService.MENSAGEM_PEDIDO_NAO_ENCONTRADO));
    }

    private Pedido buscarParaAlterar(UUID pedidoId) {
        return pedidoRepository.buscarParaAlterar(pedidoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(EntregaService.MENSAGEM_PEDIDO_NAO_ENCONTRADO));
    }

    private Pedido buscar(UUID pedidoId) {
        return pedidoRepository.findById(pedidoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(EntregaService.MENSAGEM_PEDIDO_NAO_ENCONTRADO));
    }
}
