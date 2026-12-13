package com.pizzaria.service;

import com.pizzaria.dto.request.CadastroClienteRequest;
import com.pizzaria.dto.request.LoginClienteRequest;
import com.pizzaria.dto.request.LoginFuncionarioRequest;
import com.pizzaria.dto.response.TokenResponse;
import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import com.pizzaria.exception.ConflitoException;
import com.pizzaria.exception.ContaBloqueadaException;
import com.pizzaria.exception.CredenciaisInvalidasException;
import com.pizzaria.repository.UsuarioRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final List<Perfil> PERFIS_FUNCIONARIO =
            List.of(Perfil.GARCOM, Perfil.COZINHA, Perfil.DELIVERY, Perfil.ADMIN);
    public static final String MENSAGEM_TELEFONE_CADASTRADO = "Telefone ja cadastrado";
    private static final List<Perfil> PERFIS_CLIENTE = List.of(Perfil.CLIENTE);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    /** Erros de senha contam para o bloqueio, então a transação precisa ser gravada mesmo ao lançar o erro. */
    @Transactional(noRollbackFor = CredenciaisInvalidasException.class)
    public TokenResponse loginFuncionario(LoginFuncionarioRequest requisicao) {
        Usuario funcionario = usuarioRepository
                .findByNomeAndPerfilIn(requisicao.usuario(), PERFIS_FUNCIONARIO)
                .filter(Usuario::isAtivo)
                .orElseThrow(CredenciaisInvalidasException::new);
        if (funcionario.estaBloqueado()) {
            throw new ContaBloqueadaException();
        }
        if (!senhaConfere(requisicao.senha(), funcionario)) {
            funcionario.registrarFalha();
            throw new CredenciaisInvalidasException();
        }
        funcionario.limparFalhas();
        return new TokenResponse(jwtService.gerarToken(funcionario));
    }

    @Transactional(readOnly = true)
    public TokenResponse loginCliente(LoginClienteRequest requisicao) {
        Usuario cliente = usuarioRepository
                .findByTelefoneAndPerfilIn(somenteDigitos(requisicao.telefone()), PERFIS_CLIENTE)
                .orElseThrow(CredenciaisInvalidasException::new);
        return new TokenResponse(jwtService.gerarToken(cliente));
    }

    @Transactional
    public TokenResponse cadastrarCliente(CadastroClienteRequest requisicao) {
        String telefone = somenteDigitos(requisicao.telefone());
        if (usuarioRepository.findByTelefoneAndPerfilIn(telefone, PERFIS_CLIENTE).isPresent()) {
            throw new ConflitoException(MENSAGEM_TELEFONE_CADASTRADO);
        }
        Usuario cliente = usuarioRepository.save(new Usuario(UUID.randomUUID(), requisicao.nome().trim(), telefone,
                Perfil.CLIENTE, null));
        return new TokenResponse(jwtService.gerarToken(cliente));
    }

    private boolean senhaConfere(String senha, Usuario usuario) {
        return usuario.getCredenciais() != null && passwordEncoder.matches(senha, usuario.getCredenciais());
    }

    private static String somenteDigitos(String telefone) {
        return telefone == null ? null : telefone.replaceAll("\\D", "");
    }
}
