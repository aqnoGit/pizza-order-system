package com.pizzaria.mapper;

import com.pizzaria.dto.response.EntradaPorFormaResponse;
import com.pizzaria.dto.response.ResumoCaixaResponse;
import com.pizzaria.dto.response.SaidaCaixaResponse;
import com.pizzaria.entity.Caixa;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.FormaPagamento;
import com.pizzaria.entity.SaidaCaixa;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class CaixaMapper {

    public ResumoCaixaResponse paraResumo(Caixa caixa, String responsavel, List<Comanda> comandas,
            List<SaidaCaixa> saidas) {
        BigDecimal totalEntradas = somar(comandas, comanda -> comanda.getFormaPagamento() != FormaPagamento.EM_ABERTO);
        BigDecimal dinheiroRecebido = somar(comandas, comanda -> comanda.getFormaPagamento() == FormaPagamento.DINHEIRO);
        BigDecimal totalSaidas = saidas.stream().map(SaidaCaixa::getValor).reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ResumoCaixaResponse(
                caixa.getId(),
                caixa.getStatus(),
                responsavel,
                caixa.getAbertoEm(),
                caixa.getFechadoEm(),
                caixa.getFundoAbertura(),
                somarPorForma(comandas),
                totalEntradas,
                saidas.stream().map(this::paraSaida).toList(),
                totalSaidas,
                caixa.esperadoEmCaixa(totalEntradas, totalSaidas),
                caixa.getValorContado(),
                caixa.getObservacao());
    }

    private SaidaCaixaResponse paraSaida(SaidaCaixa saida) {
        return new SaidaCaixaResponse(saida.getId(), saida.getValor(), saida.getMotivo(), saida.getRegistradaEm());
    }

    private List<EntradaPorFormaResponse> somarPorForma(List<Comanda> comandas) {
        Map<FormaPagamento, BigDecimal> totais = comandas.stream()
                .filter(comanda -> comanda.getFormaPagamento() != null)
                .collect(Collectors.groupingBy(Comanda::getFormaPagamento,
                        Collectors.reducing(BigDecimal.ZERO, Comanda::getValorTotal, BigDecimal::add)));
        return Arrays.stream(FormaPagamento.values())
                .filter(totais::containsKey)
                .map(forma -> new EntradaPorFormaResponse(forma, totais.get(forma)))
                .toList();
    }

    private BigDecimal somar(List<Comanda> comandas, Predicate<Comanda> criterio) {
        return comandas.stream()
                .filter(criterio)
                .map(Comanda::getValorTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
