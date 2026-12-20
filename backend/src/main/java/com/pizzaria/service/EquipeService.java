package com.pizzaria.service;

import com.pizzaria.dto.request.IntegranteRequest;
import com.pizzaria.dto.response.IntegranteResponse;
import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import com.pizzaria.exception.ConflitoException;
import com.pizzaria.exception.RecursoNaoEncontradoException;
import com.pizzaria.mapper.EquipeMapper;
import com.pizzaria.repository.UsuarioRepository;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EquipeService {

    public static final String MENSAGEM_INTEGRANTE_NAO_ENCONTRADO = "Integrante nao encontrado";

    public static final String MENSAGEM_USUARIO_JA_EXISTE = "Ja existe um integrante com este usuario";

    public static final String MENSAGEM_EXCLUIR_ADMIN = "O administrador não pode ser excluído";
    public static final String MENSAGEM_SENHA_OBRIGATORIA = "Informe a senha do novo integrante";

    private static final List<Perfil> PERFIS_DA_EQUIPE =
            List.of(Perfil.GARCOM, Perfil.COZINHA, Perfil.DELIVERY, Perfil.ADMIN);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final EquipeMapper equipeMapper;

    @Transactional(readOnly = true)
    public List<IntegranteResponse> listar() {
        return usuarioRepository.findByPerfilInAndExcluidoEmIsNull(PERFIS_DA_EQUIPE).stream()
                .map(equipeMapper::paraResponse)
                .toList();
    }

    @Transactional
    public IntegranteResponse criar(IntegranteRequest requisicao) {
        if (requisicao.senha() == null) {
            throw new ConflitoException(MENSAGEM_SENHA_OBRIGATORIA);
        }
        if (usuarioRepository.existsByNome(requisicao.usuario())) {
            throw new ConflitoException(MENSAGEM_USUARIO_JA_EXISTE);
        }
        Usuario usuario = usuarioRepository.save(Usuario.funcionario(
                requisicao.nome(),
                requisicao.usuario(),
                Perfil.valueOf(requisicao.perfil()),
                passwordEncoder.encode(requisicao.senha())));
        return equipeMapper.paraResponse(usuario);
    }

    @Transactional
    public IntegranteResponse atualizar(UUID id, IntegranteRequest requisicao) {
        Usuario usuario = buscar(id);
        if (usuarioRepository.existsByNomeAndIdNot(requisicao.usuario(), id)) {
            throw new ConflitoException(MENSAGEM_USUARIO_JA_EXISTE);
        }
        usuario.atualizarDados(requisicao.nome(), requisicao.usuario(), Perfil.valueOf(requisicao.perfil()));
        if (requisicao.senha() != null) {
            usuario.trocarCredenciais(passwordEncoder.encode(requisicao.senha()));
        }
        return equipeMapper.paraResponse(usuario);
    }

    @Transactional
    public IntegranteResponse alterarAtivo(UUID id, boolean ativo) {
        Usuario usuario = buscar(id);
        usuario.alterarAtivo(ativo);
        return equipeMapper.paraResponse(usuario);
    }

    @Transactional
    public void excluir(UUID id) {
        Usuario usuario = buscar(id);
        if (usuario.getPerfil() == Perfil.ADMIN) {
            throw new ConflitoException(MENSAGEM_EXCLUIR_ADMIN);
        }
        usuario.excluir();
    }

    @Transactional
    public IntegranteResponse desbloquear(UUID id) {
        Usuario usuario = buscar(id);
        usuario.desbloquear();
        return equipeMapper.paraResponse(usuario);
    }

    private Usuario buscar(UUID id) {
        return usuarioRepository.findById(id)
                .filter(usuario -> PERFIS_DA_EQUIPE.contains(usuario.getPerfil()) && usuario.getExcluidoEm() == null)
                .orElseThrow(() -> new RecursoNaoEncontradoException(MENSAGEM_INTEGRANTE_NAO_ENCONTRADO));
    }
}
