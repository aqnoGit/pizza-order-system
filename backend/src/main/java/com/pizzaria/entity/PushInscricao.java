package com.pizzaria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Celular ou navegador que pediu para receber avisos mesmo com a tela fechada (Web Push). */
@Entity
@Table(name = "push_inscricoes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PushInscricao {

    @Id
    private UUID id;

    @Column(name = "usuario_id", nullable = false)
    private UUID usuarioId;

    @Column(nullable = false)
    private String endpoint;

    @Column(nullable = false)
    private String p256dh;

    @Column(nullable = false)
    private String auth;

    @Column(name = "criado_em", nullable = false)
    private OffsetDateTime criadoEm;

    public PushInscricao(UUID usuarioId, String endpoint, String p256dh, String auth) {
        this.id = UUID.randomUUID();
        this.criadoEm = OffsetDateTime.now();
        atualizar(usuarioId, p256dh, auth);
        this.endpoint = endpoint;
    }

    public void atualizar(UUID usuarioId, String p256dh, String auth) {
        this.usuarioId = usuarioId;
        this.p256dh = p256dh;
        this.auth = auth;
    }
}
