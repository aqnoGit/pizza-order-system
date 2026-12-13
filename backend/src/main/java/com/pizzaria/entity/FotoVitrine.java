package com.pizzaria.entity;

import jakarta.persistence.Basic;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Foto do delivery configurada pelo admin. */
@Entity
@Table(name = "fotos_vitrine")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FotoVitrine {

    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LocalFoto local;

    @Column(nullable = false)
    private Integer ordem;

    @Column(nullable = false)
    private String tipo;

    @Basic(fetch = FetchType.LAZY)
    @Column(nullable = false, columnDefinition = "bytea")
    private byte[] conteudo;

    /** Largura da logo na abertura, em % da largura da tela. */
    @Column(name = "logo_largura")
    private Integer logoLargura;

    /** Distância da logo até o topo na abertura, em % da altura da tela. */
    @Column(name = "logo_topo")
    private Integer logoTopo;

    @Column(name = "criado_em", nullable = false)
    private OffsetDateTime criadoEm;

    public FotoVitrine(LocalFoto local, int ordem, String tipo, byte[] conteudo) {
        this.id = UUID.randomUUID();
        this.local = local;
        this.ordem = ordem;
        this.tipo = tipo;
        this.conteudo = conteudo;
        this.criadoEm = OffsetDateTime.now();
    }

    public void ajustarLogo(Integer largura, Integer topo) {
        this.logoLargura = largura;
        this.logoTopo = topo;
    }

    public void mudarOrdem(int ordem) {
        this.ordem = ordem;
    }
}
