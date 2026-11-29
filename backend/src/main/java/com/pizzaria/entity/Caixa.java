package com.pizzaria.entity;

import com.pizzaria.exception.ConflitoException;
import com.pizzaria.exception.ObservacaoInvalidaException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "caixas")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Caixa {

    public static final int TAMANHO_MAXIMO_OBSERVACAO = 500;

    public static final String MENSAGEM_CAIXA_FECHADO = "Caixa ja esta fechado";

    public static final String MENSAGEM_OBSERVACAO_MUITO_LONGA = "Observacao deve ter no maximo 500 caracteres";

    @Id
    private UUID id;

    @Column(name = "responsavel_id", nullable = false)
    private UUID responsavelId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusCaixa status;

    @Column(name = "aberto_em", nullable = false)
    private LocalDateTime abertoEm;

    @Column(name = "fechado_em")
    private LocalDateTime fechadoEm;

    @Column(name = "fundo_abertura", nullable = false)
    private BigDecimal fundoAbertura;

    @Column(name = "valor_contado")
    private BigDecimal valorContado;

    @Column(length = TAMANHO_MAXIMO_OBSERVACAO)
    private String observacao;

    private Caixa(UUID id, UUID responsavelId, BigDecimal fundoAbertura) {
        this.id = id;
        this.responsavelId = responsavelId;
        this.status = StatusCaixa.ABERTO;
        this.abertoEm = LocalDateTime.now();
        this.fundoAbertura = fundoAbertura;
    }

    public static Caixa abrir(UUID responsavelId, BigDecimal fundoAbertura) {
        return new Caixa(UUID.randomUUID(), responsavelId, fundoAbertura);
    }

    public boolean estaAberto() {
        return status == StatusCaixa.ABERTO;
    }

    public void fechar(BigDecimal valorContado, String observacao) {
        if (!estaAberto()) {
            throw new ConflitoException(MENSAGEM_CAIXA_FECHADO);
        }
        if (observacao != null && observacao.length() > TAMANHO_MAXIMO_OBSERVACAO) {
            throw new ObservacaoInvalidaException(MENSAGEM_OBSERVACAO_MUITO_LONGA);
        }
        this.valorContado = valorContado;
        this.observacao = observacao;
        this.status = StatusCaixa.FECHADO;
        this.fechadoEm = LocalDateTime.now();
    }

    public BigDecimal esperadoEmCaixa(BigDecimal dinheiroRecebido, BigDecimal totalSaidas) {
        return fundoAbertura.add(dinheiroRecebido).subtract(totalSaidas);
    }
}
