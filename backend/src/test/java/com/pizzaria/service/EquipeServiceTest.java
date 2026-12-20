package com.pizzaria.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.pizzaria.dto.request.IntegranteRequest;
import com.pizzaria.dto.response.IntegranteResponse;
import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import com.pizzaria.exception.ConflitoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.EquipeMapper;
import com.pizzaria.repository.UsuarioRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class EquipeServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Spy
    private EquipeMapper equipeMapper = new EquipeMapper();

    @InjectMocks
    private EquipeService equipeService;

    @Test
    void criaIntegranteComSenhaCodificada() {
        when(usuarioRepository.existsByNome("joao")).thenReturn(false);
        when(passwordEncoder.encode("segredo123")).thenReturn("hash");
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(chamada -> chamada.getArgument(0));

        IntegranteResponse resposta = equipeService.criar(
                new IntegranteRequest("João Silva", "joao", "segredo123", "GARCOM"));

        assertThat(resposta.nome()).isEqualTo("João Silva");
        assertThat(resposta.usuario()).isEqualTo("joao");
        assertThat(resposta.perfil()).isEqualTo("GARCOM");
        assertThat(resposta.ativo()).isTrue();
    }

    @Test
    void naoCriaIntegranteComUsuarioJaExistente() {
        when(usuarioRepository.existsByNome("joao")).thenReturn(true);

        assertThatThrownBy(() -> equipeService.criar(new IntegranteRequest("João", "joao", "segredo123", "GARCOM")))
                .isInstanceOf(ConflitoException.class)
                .hasMessage(EquipeService.MENSAGEM_USUARIO_JA_EXISTE);
    }

    @Test
    void naoCriaIntegranteSemSenha() {
        assertThatThrownBy(() -> equipeService.criar(new IntegranteRequest("João", "joao", null, "GARCOM")))
                .isInstanceOf(ConflitoException.class)
                .hasMessage(EquipeService.MENSAGEM_SENHA_OBRIGATORIA);
    }

    @Test
    void excluiIntegranteSemApagarDoBanco() {
        Usuario usuario = Usuario.funcionario("Maria", "maria", Perfil.COZINHA, "hash");
        when(usuarioRepository.findById(usuario.getId())).thenReturn(Optional.of(usuario));

        equipeService.excluir(usuario.getId());

        assertThat(usuario.getExcluidoEm()).isNotNull();
        assertThat(usuario.isAtivo()).isFalse();
        assertThat(usuario.getCredenciais()).isNull();
        assertThat(usuario.getNome()).isNotEqualTo("maria");
    }

    @Test
    void naoExcluiAdministrador() {
        Usuario admin = Usuario.funcionario("Dona", "dona", Perfil.ADMIN, "hash");
        when(usuarioRepository.findById(admin.getId())).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> equipeService.excluir(admin.getId()))
                .isInstanceOf(ConflitoException.class)
                .hasMessage(EquipeService.MENSAGEM_EXCLUIR_ADMIN);
        assertThat(admin.getExcluidoEm()).isNull();
    }

    @Test
    void desativaIntegranteExistente() {
        Usuario usuario = Usuario.funcionario("Maria", "maria", Perfil.COZINHA, "hash");
        when(usuarioRepository.findById(usuario.getId())).thenReturn(Optional.of(usuario));

        IntegranteResponse resposta = equipeService.alterarAtivo(usuario.getId(), false);

        assertThat(resposta.ativo()).isFalse();
    }

    @Test
    void integranteInexistenteFalha() {
        UUID id = UUID.randomUUID();
        when(usuarioRepository.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> equipeService.alterarAtivo(id, true))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage(EquipeService.MENSAGEM_INTEGRANTE_NAO_ENCONTRADO);
    }
}
