package com.pizzaria.config;

import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import com.pizzaria.repository.UsuarioRepository;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
@RequiredArgsConstructor
public class UsuariosDevSeed implements CommandLineRunner {

    static final List<UsuarioDev> USUARIOS = List.of(
            new UsuarioDev("garcom", "00000000001", Perfil.GARCOM, "garcom123"),
            new UsuarioDev("cozinha", "00000000002", Perfil.COZINHA, "cozinha123"),
            new UsuarioDev("delivery", "00000000003", Perfil.DELIVERY, "delivery123"));

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... argumentos) {
        for (UsuarioDev usuario : USUARIOS) {
            if (!usuarioRepository.existsByNomeAndPerfil(usuario.nome(), usuario.perfil())) {
                usuarioRepository.save(new Usuario(
                        UUID.randomUUID(),
                        usuario.nome(),
                        usuario.telefone(),
                        usuario.perfil(),
                        passwordEncoder.encode(usuario.senha())));
            }
        }
    }

    record UsuarioDev(String nome, String telefone, Perfil perfil, String senha) {
    }
}
