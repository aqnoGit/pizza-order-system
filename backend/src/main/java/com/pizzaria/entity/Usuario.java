package com.pizzaria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "usuarios")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Usuario {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String nome;

    @Column(name = "nome_completo", nullable = false)
    private String nomeCompleto;

    private String telefone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Perfil perfil;

    private String credenciais;

    @Column(nullable = false)
    private boolean ativo;

    @Column(name = "tentativas_falhas", nullable = false)
    private int tentativasFalhas;

    @Column(nullable = false)
    private boolean bloqueado;

    /** Preenchido quando a gestão exclui o membro (o registro fica pelo histórico). */
    @Column(name = "excluido_em")
    private OffsetDateTime excluidoEm;

    public static final int LIMITE_TENTATIVAS = 3;

    public Usuario(UUID id, String nome, String telefone, Perfil perfil, String credenciais) {
        this(id, nome, nome, telefone, perfil, credenciais);
    }

    private Usuario(UUID id, String nome, String nomeCompleto, String telefone, Perfil perfil, String credenciais) {
        this.id = id;
        this.nome = nome;
        this.nomeCompleto = nomeCompleto;
        this.telefone = telefone;
        this.perfil = perfil;
        this.credenciais = credenciais;
        this.ativo = true;
    }

    public static Usuario funcionario(String nomeCompleto, String usuario, Perfil perfil, String credenciais) {
        return new Usuario(UUID.randomUUID(), usuario, nomeCompleto, null, perfil, credenciais);
    }

    public void atualizarDados(String nomeCompleto, String usuario, Perfil perfil) {
        this.nomeCompleto = nomeCompleto;
        this.nome = usuario;
        this.perfil = perfil;
    }

    public void trocarCredenciais(String credenciais) {
        this.credenciais = credenciais;
    }

    public void alterarAtivo(boolean ativo) {
        this.ativo = ativo;
    }

    /** Tira da equipe sem apagar: não entra mais e o nome de usuário fica livre para outro cadastro. */
    public void excluir() {
        this.ativo = false;
        this.credenciais = null;
        this.nome = "excluido-" + id;
        this.excluidoEm = OffsetDateTime.now();
    }

    public boolean estaBloqueado() {
        return bloqueado;
    }

    public void registrarFalha() {
        tentativasFalhas++;
        if (tentativasFalhas >= LIMITE_TENTATIVAS) {
            bloqueado = true;
            tentativasFalhas = 0;
        }
    }

    public void limparFalhas() {
        tentativasFalhas = 0;
    }

    public void desbloquear() {
        bloqueado = false;
        tentativasFalhas = 0;
    }
}
