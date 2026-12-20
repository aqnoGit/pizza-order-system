package com.pizzaria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Se a pizzaria está aceitando pedidos do delivery agora. A gestão abre e fecha. */
@Entity
@Table(name = "funcionamento")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Funcionamento {

    public static final Integer ID_UNICO = 1;

    @Id
    private Integer id;

    @Column(nullable = false)
    private boolean aberta;

    @Column(name = "alterado_em", nullable = false)
    private OffsetDateTime alteradoEm;

    /** "dia=HH:mm-HH:mm" separados por ";" (dia ISO: 1 = segunda ... 7 = domingo). */
    @Column(nullable = false)
    private String horarios = "";

    public void definirHorarios(String horarios) {
        this.horarios = horarios;
    }

    public void alterar(boolean aberta) {
        this.aberta = aberta;
        this.alteradoEm = OffsetDateTime.now();
    }
}
