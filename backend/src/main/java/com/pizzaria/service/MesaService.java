package com.pizzaria.service;

import com.pizzaria.dto.response.MesaResponse;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.Mesa;
import com.pizzaria.entity.StatusComanda;
import com.pizzaria.entity.StatusMesa;
import java.math.BigDecimal;
import com.pizzaria.exception.ConflitoException;
import java.util.UUID;
import com.pizzaria.mapper.MesaMapper;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.repository.ComandaRepository;
import com.pizzaria.repository.MesaRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MesaService {

    private final MesaRepository mesaRepository;
    private final MesaMapper mesaMapper;
    private final ComandaRepository comandaRepository;

    @Transactional
    public MesaResponse criar(Integer numero) {
        if (mesaRepository.existsByNumero(numero)) {
            throw new ConflitoException("Já existe uma mesa com o número " + numero);
        }
        Mesa mesa = new Mesa(UUID.randomUUID(), numero, StatusMesa.LIVRE);
        return mesaMapper.paraResponse(mesaRepository.save(mesa));
    }

    @Transactional
    public MesaResponse alterarAtiva(UUID id, boolean ativa) {
        Mesa mesa = buscar(id);
        if (!ativa && mesa.getStatus() == StatusMesa.OCUPADA) {
            throw new ConflitoException("Não é possível inativar uma mesa ocupada");
        }
        mesa.alterarAtiva(ativa);
        return mesaMapper.paraResponse(mesa);
    }

    @Transactional
    public void remover(UUID id) {
        Mesa mesa = buscar(id);
        if (mesa.getStatus() == StatusMesa.OCUPADA || comandaRepository.existsByMesaId(id)) {
            throw new ConflitoException("A mesa tem comanda ou está ocupada. Use inativar.");
        }
        mesaRepository.delete(mesa);
    }

    private Mesa buscar(UUID id) {
        return mesaRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Mesa não encontrada"));
    }

    @Transactional(readOnly = true)
    public List<MesaResponse> listar() {
        return mesaRepository.findAllByOrderByNumeroAsc().stream()
                .map(mesa -> mesaMapper.paraResponse(mesa, valorDaComandaAberta(mesa.getId())))
                .toList();
    }

    private BigDecimal valorDaComandaAberta(UUID mesaId) {
        return comandaRepository.findByMesaIdAndStatus(mesaId, StatusComanda.ABERTA)
                .map(Comanda::getValorTotal)
                .orElse(null);
    }
}
