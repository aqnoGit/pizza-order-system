package com.pizzaria.service;

import com.pizzaria.dto.request.HorarioAtendimentoRequest;
import com.pizzaria.dto.response.FuncionamentoResponse;
import com.pizzaria.entity.Funcionamento;
import com.pizzaria.exception.ConflitoException;
import com.pizzaria.repository.FuncionamentoRepository;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.TreeMap;
import java.util.stream.Collectors;
import java.time.format.DateTimeFormatter;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FuncionamentoService {

    public static final String MENSAGEM_FECHADA = "A pizzaria esta fechada no momento e nao esta aceitando pedidos";
    /** O app do cliente escuta aqui para mostrar aberto/fechado na hora. */
    public static final String TOPICO = "/topic/funcionamento";

    private final FuncionamentoRepository repository;
    private final SimpMessagingTemplate mensageria;

    @Transactional(readOnly = true)
    public FuncionamentoResponse buscar() {
        return paraResponse(atual());
    }

    @Transactional
    public FuncionamentoResponse alterar(boolean aberta) {
        Funcionamento funcionamento = atual();
        funcionamento.alterar(aberta);
        FuncionamentoResponse resposta = paraResponse(funcionamento);
        mensageria.convertAndSend(TOPICO, resposta);
        return resposta;
    }

    @Transactional
    public FuncionamentoResponse definirHorario(HorarioAtendimentoRequest requisicao) {
        Funcionamento funcionamento = atual();
        String horarios = requisicao.dias().stream()
                .collect(Collectors.toMap(HorarioAtendimentoRequest.Dia::dia, dia -> dia, (primeiro, segundo) -> segundo, TreeMap::new))
                .values().stream()
                .map(dia -> dia.dia() + "=" + hora(dia.abreAs()) + "-" + hora(dia.fechaAs()))
                .collect(Collectors.joining(";"));
        funcionamento.definirHorarios(horarios);
        FuncionamentoResponse resposta = paraResponse(funcionamento);
        mensageria.convertAndSend(TOPICO, resposta);
        return resposta;
    }

    /** Barra pedidos do delivery com a pizzaria fechada. */
    @Transactional(readOnly = true)
    public void exigirAberta() {
        if (!atual().isAberta()) {
            throw new ConflitoException(MENSAGEM_FECHADA);
        }
    }

    private Funcionamento atual() {
        return repository.findById(Funcionamento.ID_UNICO).orElseThrow();
    }

    private static FuncionamentoResponse paraResponse(Funcionamento funcionamento) {
        return new FuncionamentoResponse(funcionamento.isAberta(), funcionamento.getAlteradoEm(), lerHorarios(funcionamento.getHorarios()));
    }

    private static List<FuncionamentoResponse.HorarioDia> lerHorarios(String horarios) {
        if (horarios == null || horarios.isBlank()) {
            return List.of();
        }
        return Arrays.stream(horarios.split(";"))
                .map(trecho -> {
                    String[] diaEHoras = trecho.split("=");
                    String[] horas = diaEHoras[1].split("-");
                    return new FuncionamentoResponse.HorarioDia(Integer.parseInt(diaEHoras[0]), horas[0], horas[1]);
                })
                .toList();
    }

    private static String hora(LocalTime hora) {
        return hora.format(DateTimeFormatter.ofPattern("HH:mm"));
    }
}
