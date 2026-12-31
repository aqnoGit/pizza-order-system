package com.pizzaria.mapper;

import com.pizzaria.dto.response.EntradaCaixaResponse;
import com.pizzaria.dto.response.EntradaPorFormaResponse;
import com.pizzaria.dto.response.ResumoCaixaResponse;
import com.pizzaria.dto.response.SaidaCaixaResponse;
import com.pizzaria.entity.Caixa;
import com.pizzaria.entity.Comanda;
import com.pizzaria.entity.EntradaCaixa;
import com.pizzaria.entity.FormaPagamento;
import com.pizzaria.entity.SaidaCaixa;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Predicate;
import org.springframework.stereotype.Component;

@Component
public class CaixaMapper {

    public ResumoCaixaResponse paraResumo(Caixa caixa, String responsavel, List<Comanda> comandas,
            Map<UUID, Integer> numerosDasMesas, List<EntradaCaixa> entradas, List<SaidaCaixa> saidas) {
        BigDecimal totalEntradas = somar(comandas, comanda -> comanda.getFormaPagamento() != FormaPagamento.EM_ABERTO)
                .add(entradas.stream().map(EntradaCaixa::getValor).reduce(BigDecimal.ZERO, BigDecimal::add));
        BigDecimal totalSaidas = saidas.stream().map(SaidaCaixa::getValor).reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ResumoCaixaResponse(
                caixa.getId(),
                caixa.getStatus(),
                responsavel,
                caixa.getAbertoEm(),
                caixa.getFechadoEm(),
                caixa.getFundoAbertura(),
                somarPorForma(comandas, entradas),
                totalEntradas,
                listarEntradas(comandas, numerosDasMesas, entradas),
                saidas.stream().map(this::paraSaida).toList(),
                totalSaidas,
                caixa.esperadoEmCaixa(totalEntradas, totalSaidas),
                caixa.getValorContado(),
                caixa.getObservacao());
    }

    private SaidaCaixaResponse paraSaida(SaidaCaixa saida) {
        return new SaidaCaixaResponse(saida.getId(), saida.getValor(), saida.getMotivo(), saida.getRegistradaEm());
    }

    /** Comandas recebidas e lançamentos manuais, na ordem em que entraram no caixa. */
    private List<EntradaCaixaResponse> listarEntradas(List<Comanda> comandas, Map<UUID, Integer> numerosDasMesas,
            List<EntradaCaixa> entradas) {
        var recebidas = comandas.stream()
                .filter(comanda -> comanda.getFormaPagamento() != FormaPagamento.EM_ABERTO
                        && comanda.getValorTotal().signum() > 0)
                .map(comanda -> new EntradaCaixaResponse(comanda.getId(), comanda.getValorTotal(),
                        comanda.getFormaPagamento(), descricaoDaComanda(comanda, numerosDasMesas),
                        comanda.getFechadaEm(), false));
        var manuais = entradas.stream()
                .map(entrada -> new EntradaCaixaResponse(entrada.getId(), entrada.getValor(),
                        entrada.getFormaPagamento(), entrada.getDescricao(), entrada.getRegistradaEm(), true));
        return java.util.stream.Stream.concat(recebidas, manuais)
                .sorted(Comparator.comparing(EntradaCaixaResponse::registradaEm,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }

    private String descricaoDaComanda(Comanda comanda, Map<UUID, Integer> numerosDasMesas) {
        if (comanda.ehEntrega()) {
            return comanda.getEndereco() == null ? "Retirada" : "Delivery";
        }
        Integer numero = numerosDasMesas.get(comanda.getMesaId());
        return numero == null ? "Mesa" : "Mesa " + numero;
    }

    private List<EntradaPorFormaResponse> somarPorForma(List<Comanda> comandas, List<EntradaCaixa> entradas) {
        Map<FormaPagamento, BigDecimal> totais = new EnumMap<>(FormaPagamento.class);
        comandas.stream()
                .filter(comanda -> comanda.getFormaPagamento() != null)
                .forEach(comanda -> totais.merge(comanda.getFormaPagamento(), comanda.getValorTotal(), BigDecimal::add));
        entradas.forEach(entrada -> totais.merge(entrada.getFormaPagamento(), entrada.getValor(), BigDecimal::add));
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
