package com.pizzaria.dto.response;

import com.pizzaria.entity.FormaPagamento;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record EntregaPedidoResponse(UUID id, LocalDateTime criadoEm, String status, List<ItemEntregaResponse> itens,
        String endereco, FormaPagamento pagamento, String observacao, BigDecimal subtotal, BigDecimal taxa,
        BigDecimal total, boolean retirada, LocalDateTime inicioPreparo, LocalDateTime finalizadoEm,
        LocalDateTime entregueEm, LocalDateTime pagamentoConfirmadoEm, BigDecimal trocoPara,
        boolean cartaoNaEntrega, LocalDateTime canceladoEm, int pontosUsados, int pontosQueRende,
        Integer pontosGanhos) {

    public record ItemEntregaResponse(String nome, int quantidade, BigDecimal subtotal, String tamanho,
            String categoria, UUID produtoId, List<UUID> saboresIds, UUID bordaId, String observacao,
            UUID promocaoId, String promocao, Integer pontos, Integer pontosBorda) {
    }
}
