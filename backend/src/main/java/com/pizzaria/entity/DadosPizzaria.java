package com.pizzaria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Nome, endereço, WhatsApp e taxa de entrega da pizzaria. Uma linha só (id = 1). O nome não muda pela gestão. */
@Entity
@Table(name = "dados_pizzaria")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DadosPizzaria {

    public static final Integer ID_UNICO = 1;

    @Id
    private Integer id;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false)
    private String rua;

    @Column(nullable = false)
    private String numero;

    @Column(nullable = false)
    private String bairro;

    @Column(nullable = false)
    private String cidade;

    /** Sigla da UF (ex.: BA). */
    @Column(nullable = false)
    private String estado;

    /** Só dígitos, com DDI e DDD (ex.: 5574999271239). */
    @Column(nullable = false)
    private String whatsapp;

    @Column(name = "taxa_entrega", nullable = false)
    private BigDecimal taxaEntrega;

    public void alterarEndereco(String rua, String numero, String bairro, String cidade, String estado) {
        this.rua = rua;
        this.numero = numero;
        this.bairro = bairro;
        this.cidade = cidade;
        this.estado = estado;
    }

    public void alterarWhatsapp(String whatsapp) {
        this.whatsapp = whatsapp;
    }

    public void alterarTaxaEntrega(BigDecimal taxaEntrega) {
        this.taxaEntrega = taxaEntrega;
    }

    /** "R. Professora Cliencina Rios, 229 - Centro, Várzea do Poço - BA"; campos vazios ficam de fora. */
    public String enderecoCompleto() {
        String ruaENumero = juntar(", ", rua, numero);
        String cidadeEEstado = juntar(" - ", cidade, estado);
        return juntar(" - ", ruaENumero, juntar(", ", bairro, cidadeEEstado));
    }

    private static String juntar(String separador, String primeiro, String segundo) {
        if (primeiro == null || primeiro.isBlank()) {
            return segundo == null ? "" : segundo;
        }
        return segundo == null || segundo.isBlank() ? primeiro : primeiro + separador + segundo;
    }
}
