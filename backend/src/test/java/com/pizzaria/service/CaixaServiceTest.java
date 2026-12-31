package com.pizzaria.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import com.pizzaria.dto.request.AbrirCaixaRequest;
import com.pizzaria.dto.request.RegistrarEntradaCaixaRequest;
import com.pizzaria.dto.request.RegistrarSaidaCaixaRequest;
import com.pizzaria.dto.response.ResumoCaixaResponse;
import com.pizzaria.entity.Caixa;
import com.pizzaria.entity.EntradaCaixa;
import com.pizzaria.entity.FormaPagamento;
import com.pizzaria.entity.StatusCaixa;
import com.pizzaria.exception.ConflitoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.CaixaMapper;
import com.pizzaria.repository.CaixaRepository;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.EntradaCaixaRepository;
import com.pizzaria.repository.MesaRepository;
import com.pizzaria.repository.SaidaCaixaRepository;
import com.pizzaria.repository.UsuarioRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class CaixaServiceTest {

    @Mock
    private CaixaRepository caixaRepository;

    @Mock
    private SaidaCaixaRepository saidaCaixaRepository;

    @Mock
    private EntradaCaixaRepository entradaCaixaRepository;

    @Mock
    private ComandaRepository comandaRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private MesaRepository mesaRepository;

    @Spy
    private CaixaMapper caixaMapper = new CaixaMapper();

    @InjectMocks
    private CaixaService caixaService;

    @Test
    void naoAbreCaixaQuandoJaExisteUmAberto() {
        when(caixaRepository.existsByStatus(StatusCaixa.ABERTO)).thenReturn(true);

        assertThatThrownBy(() -> caixaService.abrir(new AbrirCaixaRequest(BigDecimal.ZERO), UUID.randomUUID()))
                .isInstanceOf(ConflitoException.class)
                .hasMessage(CaixaService.MENSAGEM_CAIXA_JA_ABERTO);
    }

    @Test
    void abreCaixaComFundoInformado() {
        UUID responsavelId = UUID.randomUUID();
        when(caixaRepository.existsByStatus(StatusCaixa.ABERTO)).thenReturn(false);
        when(caixaRepository.save(any(Caixa.class))).thenAnswer(chamada -> chamada.getArgument(0));

        ResumoCaixaResponse resumo = caixaService.abrir(new AbrirCaixaRequest(new BigDecimal("200.00")), responsavelId);

        assertThat(resumo.status()).isEqualTo(StatusCaixa.ABERTO);
        assertThat(resumo.fundoAbertura()).isEqualByComparingTo("200.00");
        assertThat(resumo.esperadoEmCaixa()).isEqualByComparingTo("200.00");
    }

    @Test
    void registrarSaidaSemCaixaAbertoFalha() {
        when(caixaRepository.findByStatus(StatusCaixa.ABERTO)).thenReturn(java.util.Optional.empty());

        assertThatThrownBy(() -> caixaService.registrarSaida(
                new RegistrarSaidaCaixaRequest(BigDecimal.TEN, "compra de gas")))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage(CaixaService.MENSAGEM_NENHUM_CAIXA_ABERTO);
    }

    @Test
    void entradaManualSomaNasEntradasENoEsperado() {
        Caixa caixa = Caixa.abrir(UUID.randomUUID(), new BigDecimal("100.00"));
        EntradaCaixa entrada = EntradaCaixa.registrar(caixa.getId(), new BigDecimal("45.00"), FormaPagamento.DINHEIRO,
                "Pedido no balcão");
        when(caixaRepository.findByStatus(StatusCaixa.ABERTO)).thenReturn(java.util.Optional.of(caixa));
        when(entradaCaixaRepository.findByCaixaIdOrderByRegistradaEmAsc(caixa.getId())).thenReturn(List.of(entrada));

        ResumoCaixaResponse resumo = caixaService.registrarEntrada(
                new RegistrarEntradaCaixaRequest(new BigDecimal("45.00"), FormaPagamento.DINHEIRO, " Pedido no balcão "));

        assertThat(resumo.totalEntradas()).isEqualByComparingTo("45.00");
        assertThat(resumo.esperadoEmCaixa()).isEqualByComparingTo("145.00");
        assertThat(resumo.entradas()).singleElement()
                .satisfies(item -> assertThat(item.manual()).isTrue());
        assertThat(resumo.entradasPorForma()).singleElement()
                .satisfies(forma -> assertThat(forma.valor()).isEqualByComparingTo("45.00"));
    }

    @Test
    void historicoMostraApenasCaixasFechados() {
        Caixa fechado = Caixa.abrir(UUID.randomUUID(), BigDecimal.ZERO);
        fechado.fechar(BigDecimal.ZERO, null);
        when(caixaRepository.findByStatusOrderByAbertoEmDesc(StatusCaixa.FECHADO)).thenReturn(List.of(fechado));
        when(comandaRepository.findByCaixaIdAndStatus(eq(fechado.getId()), any())).thenReturn(List.of());
        when(saidaCaixaRepository.findByCaixaIdOrderByRegistradaEmAsc(fechado.getId())).thenReturn(List.of());

        List<ResumoCaixaResponse> historico = caixaService.historico();

        assertThat(historico).hasSize(1);
        assertThat(historico.get(0).status()).isEqualTo(StatusCaixa.FECHADO);
    }
}
