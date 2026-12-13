package com.pizzaria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "tempos_delivery")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TemposDelivery {

    public static final Integer ID_UNICO = 1;

    @Id
    private Integer id;

    @Column(name = "entrega_min", nullable = false)
    private Integer entregaMin;

    @Column(name = "retirada_min", nullable = false)
    private Integer retiradaMin;

    public void alterar(int entregaMin, int retiradaMin) {
        this.entregaMin = entregaMin;
        this.retiradaMin = retiradaMin;
    }
}
