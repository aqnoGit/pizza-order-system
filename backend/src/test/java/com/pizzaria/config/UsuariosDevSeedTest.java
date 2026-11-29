package com.pizzaria.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.pizzaria.PostgresIntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

class UsuariosDevSeedTest {

    private static final String BUSCAR_USUARIO = "select * from usuarios where nome = ? and perfil = ?";

    @Nested
    @ActiveProfiles({"test", "dev"})
    class ComPerfilDev extends PostgresIntegrationTest {

        @Autowired
        private JdbcTemplate jdbcTemplate;

        @Autowired
        private PasswordEncoder passwordEncoder;

        @Test
        void criaGarcomECozinhaComSenhaEmBcrypt() {
            for (UsuariosDevSeed.UsuarioDev esperado : UsuariosDevSeed.USUARIOS) {
                Map<String, Object> usuario = jdbcTemplate.queryForMap(
                        BUSCAR_USUARIO, esperado.nome(), esperado.perfil().name());

                assertThat(usuario.get("perfil")).isEqualTo(esperado.perfil().name());
                assertThat(passwordEncoder.matches(esperado.senha(), (String) usuario.get("credenciais"))).isTrue();
            }
        }
    }

    @Nested
    class SemPerfilDev extends PostgresIntegrationTest {

        @Autowired
        private org.springframework.context.ApplicationContext contexto;

        @Test
        void naoRegistraOSeed() {
            assertThat(contexto.getBeansOfType(UsuariosDevSeed.class)).isEmpty();
        }
    }
}
