package com.pizzaria.entity;

import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Saldo de pontos do cliente calculado a partir dos movimentos, sem guardar saldo em lugar nenhum.
 * <ul>
 * <li>Cada ponto vale no máximo {@value #MESES_DE_VALIDADE} meses depois de ganho.</li>
 * <li>O resgate usa primeiro os pontos mais antigos; o estorno devolve exatamente os pontos que o resgate usou.</li>
 * </ul>
 */
public final class CarteiraDePontos {

    public static final int MESES_DE_VALIDADE = 12;

    /**
     * Pontos que restam, quando vencem os mais antigos e quantos vencem nessa data ({@code venceEm} null sem saldo).
     */
    public record Saldo(int pontos, LocalDateTime venceEm, int pontosVencendo) {
    }

    private static final class Lote {
        private int restante;
        private final LocalDateTime ganhoEm;

        private Lote(int restante, LocalDateTime ganhoEm) {
            this.restante = restante;
            this.ganhoEm = ganhoEm;
        }

        private LocalDateTime venceEm() {
            return ganhoEm.plusMonths(MESES_DE_VALIDADE);
        }
    }

    private final Deque<Lote> lotes = new ArrayDeque<>();
    private final Map<UUID, List<Lote>> usadosPorPedido = new HashMap<>();

    private CarteiraDePontos() {
    }

    public static Saldo saldo(List<PontosMovimento> movimentos, LocalDateTime agora) {
        CarteiraDePontos carteira = new CarteiraDePontos();
        movimentos.stream()
                .filter(movimento -> !movimento.getCriadoEm().isAfter(agora))
                .sorted(Comparator.comparing(PontosMovimento::getCriadoEm))
                .forEach(carteira::aplicar);
        carteira.vencerAte(agora);
        return carteira.saldoAtual();
    }

    private void aplicar(PontosMovimento movimento) {
        LocalDateTime quando = movimento.getCriadoEm();
        vencerAte(quando);
        switch (movimento.getTipo()) {
            case GANHO -> lotes.addLast(new Lote(movimento.getPontos(), quando));
            case RESGATE -> usadosPorPedido.put(movimento.getPedidoId(), usar(movimento.getPontos()));
            case ESTORNO -> devolver(usadosPorPedido.remove(movimento.getPedidoId()));
        }
    }

    /** Tira os pontos dos lotes mais antigos e devolve o que saiu de cada um (para o estorno). */
    private List<Lote> usar(int pontos) {
        List<Lote> usados = new ArrayList<>();
        int falta = pontos;
        while (falta > 0 && !lotes.isEmpty()) {
            Lote lote = lotes.peekFirst();
            int tirado = Math.min(falta, lote.restante);
            lote.restante -= tirado;
            falta -= tirado;
            usados.add(new Lote(tirado, lote.ganhoEm));
            if (lote.restante == 0) {
                lotes.pollFirst();
            }
        }
        return usados;
    }

    /** Os pontos voltam com a data em que foram ganhos, na ordem certa entre os lotes. */
    private void devolver(List<Lote> usados) {
        if (usados == null) {
            return;
        }
        List<Lote> juntos = new ArrayList<>(lotes);
        juntos.addAll(usados);
        juntos.sort(Comparator.comparing(lote -> lote.ganhoEm));
        lotes.clear();
        lotes.addAll(juntos);
    }

    private void vencerAte(LocalDateTime momento) {
        lotes.removeIf(lote -> !momento.isBefore(lote.venceEm()));
    }

    private Saldo saldoAtual() {
        int pontos = lotes.stream().mapToInt(lote -> lote.restante).sum();
        if (pontos == 0) {
            return new Saldo(0, null, 0);
        }
        LocalDateTime venceEm = lotes.peekFirst().venceEm();
        // Lotes ganhos no mesmo dia do mais antigo vencem juntos.
        int vencendo = lotes.stream()
                .filter(lote -> lote.venceEm().toLocalDate().equals(venceEm.toLocalDate()))
                .mapToInt(lote -> lote.restante)
                .sum();
        return new Saldo(pontos, venceEm, vencendo);
    }
}
