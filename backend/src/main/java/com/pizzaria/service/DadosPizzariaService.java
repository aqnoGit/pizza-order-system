package com.pizzaria.service;

import com.pizzaria.dto.request.DadosPizzariaRequest;
import com.pizzaria.dto.response.DadosPizzariaResponse;
import com.pizzaria.entity.DadosPizzaria;
import com.pizzaria.repository.DadosPizzariaRepository;
import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class DadosPizzariaService {

    private final DadosPizzariaRepository repository;

    @Transactional(readOnly = true)
    public DadosPizzariaResponse buscar() {
        return paraResponse(atual());
    }

    @Transactional
    public DadosPizzariaResponse alterar(DadosPizzariaRequest requisicao) {
        DadosPizzaria dados = atual();
        dados.alterarEndereco(limpo(requisicao.rua()), limpo(requisicao.numero()), limpo(requisicao.bairro()),
                limpo(requisicao.cidade()), limpo(requisicao.estado()).toUpperCase());
        dados.alterarWhatsapp(limpo(requisicao.whatsapp()));
        dados.alterarTaxaEntrega(requisicao.taxaEntrega() == null ? BigDecimal.ZERO : requisicao.taxaEntrega());
        return paraResponse(dados);
    }

    /** Taxa cobrada nos pedidos de entrega (retirada não paga). */
    @Transactional(readOnly = true)
    public BigDecimal taxaEntrega() {
        return atual().getTaxaEntrega();
    }

    private static String limpo(String valor) {
        return valor == null ? "" : valor.trim();
    }

    private DadosPizzaria atual() {
        return repository.findById(DadosPizzaria.ID_UNICO).orElseThrow();
    }

    private static DadosPizzariaResponse paraResponse(DadosPizzaria dados) {
        return new DadosPizzariaResponse(dados.getNome(), dados.getRua(), dados.getNumero(), dados.getBairro(),
                dados.getCidade(), dados.getEstado(), dados.enderecoCompleto(), dados.getWhatsapp(), dados.getTaxaEntrega());
    }
}
