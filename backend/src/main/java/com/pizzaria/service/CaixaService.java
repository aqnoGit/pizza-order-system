package com.pizzaria.service;

import com.pizzaria.dto.request.AbrirCaixaRequest;
import com.pizzaria.dto.request.FecharCaixaRequest;
import com.pizzaria.dto.request.RegistrarEntradaCaixaRequest;
import com.pizzaria.dto.request.RegistrarSaidaCaixaRequest;
import com.pizzaria.dto.response.ResumoCaixaResponse;
import com.pizzaria.entity.Caixa;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.EntradaCaixa;
import com.pizzaria.entity.Mesa;
import com.pizzaria.entity.SaidaCaixa;
import com.pizzaria.entity.StatusCaixa;
import com.pizzaria.entity.StatusComanda;
import com.pizzaria.entity.Usuario;
import com.pizzaria.exception.ConflitoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.CaixaMapper;
import com.pizzaria.repository.CaixaRepository;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.EntradaCaixaRepository;
import com.pizzaria.repository.MesaRepository;
import com.pizzaria.repository.SaidaCaixaRepository;
import com.pizzaria.repository.UsuarioRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CaixaService {

    public static final String MENSAGEM_CAIXA_JA_ABERTO = "Ja existe um caixa aberto";

    public static final String MENSAGEM_NENHUM_CAIXA_ABERTO = "Nenhum caixa aberto";

    private static final String RESPONSAVEL_DESCONHECIDO = "";

    private final CaixaRepository caixaRepository;
    private final SaidaCaixaRepository saidaCaixaRepository;
    private final EntradaCaixaRepository entradaCaixaRepository;
    private final ComandaRepository comandaRepository;
    private final UsuarioRepository usuarioRepository;
    private final MesaRepository mesaRepository;
    private final CaixaMapper caixaMapper;

    @Transactional
    public ResumoCaixaResponse abrir(AbrirCaixaRequest requisicao, UUID responsavelId) {
        if (caixaRepository.existsByStatus(StatusCaixa.ABERTO)) {
            throw new ConflitoException(MENSAGEM_CAIXA_JA_ABERTO);
        }
        Caixa caixa = caixaRepository.save(Caixa.abrir(responsavelId, requisicao.fundoAbertura()));
        return resumo(caixa);
    }

    @Transactional(readOnly = true)
    public ResumoCaixaResponse caixaAtual() {
        return resumo(caixaAberto());
    }

    @Transactional
    public ResumoCaixaResponse registrarSaida(RegistrarSaidaCaixaRequest requisicao) {
        Caixa caixa = caixaAberto();
        saidaCaixaRepository.save(SaidaCaixa.registrar(caixa.getId(), requisicao.valor(), requisicao.motivo()));
        return resumo(caixa);
    }

    @Transactional
    public ResumoCaixaResponse registrarEntrada(RegistrarEntradaCaixaRequest requisicao) {
        Caixa caixa = caixaAberto();
        entradaCaixaRepository.save(EntradaCaixa.registrar(
                caixa.getId(), requisicao.valor(), requisicao.formaPagamento(), requisicao.descricao().trim()));
        return resumo(caixa);
    }

    @Transactional
    public ResumoCaixaResponse fechar(FecharCaixaRequest requisicao) {
        Caixa caixa = caixaAberto();
        caixa.fechar(requisicao.valorContado(), requisicao.observacao());
        return resumo(caixa);
    }

    @Transactional(readOnly = true)
    public List<ResumoCaixaResponse> historico() {
        return caixaRepository.findByStatusOrderByAbertoEmDesc(StatusCaixa.FECHADO).stream()
                .map(this::resumo)
                .toList();
    }

    private Caixa caixaAberto() {
        return caixaRepository.findByStatus(StatusCaixa.ABERTO)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_NENHUM_CAIXA_ABERTO));
    }

    private ResumoCaixaResponse resumo(Caixa caixa) {
        List<Comanda> comandas = comandaRepository.findByCaixaIdAndStatus(caixa.getId(), StatusComanda.FECHADA);
        List<EntradaCaixa> entradas = entradaCaixaRepository.findByCaixaIdOrderByRegistradaEmAsc(caixa.getId());
        List<SaidaCaixa> saidas = saidaCaixaRepository.findByCaixaIdOrderByRegistradaEmAsc(caixa.getId());
        return caixaMapper.paraResumo(caixa, nomeDoResponsavel(caixa.getResponsavelId()), comandas,
                numerosDasMesas(comandas), entradas, saidas);
    }

    private Map<UUID, Integer> numerosDasMesas(List<Comanda> comandas) {
        List<UUID> ids = comandas.stream().map(Comanda::getMesaId).filter(Objects::nonNull).distinct().toList();
        return mesaRepository.findAllById(ids).stream().collect(Collectors.toMap(Mesa::getId, Mesa::getNumero));
    }

    private String nomeDoResponsavel(UUID responsavelId) {
        return usuarioRepository.findById(responsavelId).map(Usuario::getNome).orElse(RESPONSAVEL_DESCONHECIDO);
    }
}
