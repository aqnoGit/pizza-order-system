package com.pizzaria.service;

import com.pizzaria.dto.request.CriarComandaRequest;
import com.pizzaria.dto.request.FecharComandaRequest;
import com.pizzaria.dto.response.ComandaDetalhesResponse;
import com.pizzaria.dto.response.ComandaResponse;
import com.pizzaria.entity.Caixa;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.ItemPedido;
import com.pizzaria.entity.Mesa;
import com.pizzaria.entity.Produto;
import com.pizzaria.entity.StatusCaixa;
import com.pizzaria.entity.StatusComanda;
import com.pizzaria.entity.StatusPedido;
import com.pizzaria.exception.ConflitoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.ComandaMapper;
import com.pizzaria.repository.CaixaRepository;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.MesaRepository;
import com.pizzaria.repository.PedidoRepository;
import com.pizzaria.repository.ProdutoRepository;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ComandaService {

    public static final String MENSAGEM_MESA_NAO_ENCONTRADA = "Mesa nao encontrada";

    public static final String MENSAGEM_COMANDA_NAO_ENCONTRADA = "Comanda nao encontrada";

    public static final String MENSAGEM_MESA_SEM_COMANDA_ABERTA = "Mesa nao possui comanda aberta";

    public static final String MENSAGEM_MESA_COM_COMANDA_ABERTA = "Mesa ja possui uma comanda aberta";

    public static final String MENSAGEM_COMANDA_JA_FECHADA = "Comanda ja esta fechada";

    private final ComandaRepository comandaRepository;
    private final MesaRepository mesaRepository;
    private final CaixaRepository caixaRepository;
    private final ComandaMapper comandaMapper;
    private final PedidoRepository pedidoRepository;
    private final ProdutoRepository produtoRepository;

    @Transactional
    public ComandaResponse criar(CriarComandaRequest requisicao, UUID garcomId) {
        Mesa mesa = mesaRepository.findById(requisicao.mesaId())
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_MESA_NAO_ENCONTRADA));
        if (comandaRepository.existsByMesaIdAndStatus(requisicao.mesaId(), StatusComanda.ABERTA)) {
            throw new ConflitoException(MENSAGEM_MESA_COM_COMANDA_ABERTA);
        }
        mesa.ocupar();
        Comanda comanda = comandaRepository.save(Comanda.abrir(requisicao.mesaId(), garcomId));
        return comandaMapper.paraResponse(comanda);
    }

    @Transactional(readOnly = true)
    public ComandaDetalhesResponse buscarPorId(UUID id) {
        Comanda comanda = comandaRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_COMANDA_NAO_ENCONTRADA));
        Map<ItemPedido, StatusPedido> statusPorItem = new IdentityHashMap<>();
        List<ItemPedido> itens = pedidoRepository.findByComandaId(id).stream()
                .flatMap(pedido -> pedido.getItens().stream().peek(item -> statusPorItem.put(item, pedido.getStatus())))
                .toList();
        List<Produto> produtos = produtosEnvolvidos(itens);
        Map<UUID, String> nomes = produtos.stream()
                .collect(Collectors.toMap(Produto::getId, Produto::getNome, (primeiro, segundo) -> primeiro));
        Map<UUID, String> categorias = produtos.stream().filter(produto -> produto.getCategoria() != null)
                .collect(Collectors.toMap(Produto::getId, Produto::getCategoria, (primeiro, segundo) -> primeiro));
        return comandaMapper.paraDetalhes(comanda, itens, nomes, categorias, statusPorItem);
    }

    private List<Produto> produtosEnvolvidos(List<ItemPedido> itens) {
        Set<UUID> produtoIds = itens.stream().flatMap(item -> item.produtosEnvolvidos().stream())
                .collect(Collectors.toSet());
        return produtoRepository.findAllById(produtoIds);
    }

    @Transactional(readOnly = true)
    public ComandaResponse buscarAbertaDaMesa(UUID mesaId) {
        Comanda comanda = comandaRepository.findByMesaIdAndStatus(mesaId, StatusComanda.ABERTA)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_MESA_SEM_COMANDA_ABERTA));
        return comandaMapper.paraResponse(comanda);
    }

    @Transactional
    public ComandaResponse fechar(UUID id, String observacao) {
        return fecharComanda(id, new FecharComandaRequest(observacao, null));
    }

    @Transactional
    public ComandaResponse fecharComanda(UUID id, FecharComandaRequest requisicao) {
        Comanda comanda = comandaRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_COMANDA_NAO_ENCONTRADA));
        if (comanda.estaFechada()) {
            throw new ConflitoException(MENSAGEM_COMANDA_JA_FECHADA);
        }
        Mesa mesa = mesaRepository.findById(comanda.getMesaId())
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_MESA_NAO_ENCONTRADA));
        comanda.fechar(comandaRepository.somarValorDosItens(id), requisicao.observacao());
        comanda.registrarPagamento(requisicao.formaPagamento());
        caixaRepository.findByStatus(StatusCaixa.ABERTO).map(Caixa::getId).ifPresent(comanda::vincularAoCaixa);
        mesa.liberar();
        return comandaMapper.paraResponse(comanda);
    }
}
