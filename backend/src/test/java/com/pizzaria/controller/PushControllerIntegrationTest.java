package com.pizzaria.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pizzaria.PostgresIntegrationTest;
import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import com.pizzaria.service.JwtService;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class PushControllerIntegrationTest extends PostgresIntegrationTest {

    private static final String ENDPOINT = "https://fcm.googleapis.com/fcm/send/teste-push";
    private static final String CORPO = """
            {"endpoint":"%s","p256dh":"BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM","auth":"tBHItJI5svbpez7KI4CCXg"}
            """.formatted(ENDPOINT);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    private final UUID garcomId = UUID.randomUUID();

    @BeforeEach
    void criarGarcom() {
        jdbcTemplate.update(
                "insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'garcom push', '11900000071', 'GARCOM', 'Teste')",
                garcomId);
    }

    @AfterEach
    void limpar() {
        jdbcTemplate.update("delete from push_inscricoes where endpoint = ?", ENDPOINT);
        jdbcTemplate.update("delete from usuarios where id = ?", garcomId);
    }

    @Test
    void garcomInscreveECancelaOCelular() throws Exception {
        mockMvc.perform(get("/push/chave-publica").header(HttpHeaders.AUTHORIZATION, token(Perfil.GARCOM)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.chavePublica").exists());

        inscrever(Perfil.GARCOM).andExpect(status().isNoContent());
        inscrever(Perfil.GARCOM).andExpect(status().isNoContent());
        assertThat(quantidade()).isEqualTo(1);

        mockMvc.perform(delete("/push/inscricoes").param("endpoint", ENDPOINT)
                        .header(HttpHeaders.AUTHORIZATION, token(Perfil.GARCOM)))
                .andExpect(status().isNoContent());
        assertThat(quantidade()).isZero();
    }

    @Test
    void cozinhaNaoSeInscreve() throws Exception {
        inscrever(Perfil.COZINHA).andExpect(status().isForbidden());
        assertThat(quantidade()).isZero();
    }

    private org.springframework.test.web.servlet.ResultActions inscrever(Perfil perfil) throws Exception {
        return mockMvc.perform(post("/push/inscricoes").header(HttpHeaders.AUTHORIZATION, token(perfil))
                .contentType(MediaType.APPLICATION_JSON).content(CORPO));
    }

    private Integer quantidade() {
        return jdbcTemplate.queryForObject("select count(*) from push_inscricoes where endpoint = ?", Integer.class,
                ENDPOINT);
    }

    private String token(Perfil perfil) {
        return "Bearer " + jwtService.gerarToken(new Usuario(garcomId, "garcom push", "11900000071", perfil, null));
    }
}
