package com.pizzaria.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pizzaria.PostgresIntegrationTest;
import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import com.pizzaria.service.JwtService;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class FuncionamentoControllerIntegrationTest extends PostgresIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    @AfterEach
    void reabrir() {
        jdbcTemplate.update("update funcionamento set aberta = true, horarios = '' where id = 1");
    }

    @Test
    void comAPizzariaFechadaOClienteNaoConsegueFazerPedido() throws Exception {
        mockMvc.perform(get("/funcionamento")).andExpect(status().isOk()).andExpect(jsonPath("$.aberta").value(true));

        mockMvc.perform(put("/funcionamento").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"aberta\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aberta").value(false));

        mockMvc.perform(get("/funcionamento")).andExpect(jsonPath("$.aberta").value(false));

        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.CLIENTE))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itens\":[{\"produtoId\":\"" + UUID.randomUUID() + "\",\"quantidade\":1}],"
                                + "\"pagamento\":\"DINHEIRO\",\"retirada\":true}"))
                .andExpect(status().isConflict());
    }

    @Test
    void aGestaoDefineDiasEHorarioDeAtendimento() throws Exception {
        mockMvc.perform(put("/funcionamento/horario").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dias\":[{\"dia\":7,\"abreAs\":\"18:00\",\"fechaAs\":\"23:00\"},{\"dia\":5,\"abreAs\":\"18:00\",\"fechaAs\":\"00:30\"}]}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/funcionamento"))
                .andExpect(jsonPath("$.horarios[0].dia").value(5))
                .andExpect(jsonPath("$.horarios[0].fechaAs").value("00:30"))
                .andExpect(jsonPath("$.horarios[1].dia").value(7))
                .andExpect(jsonPath("$.horarios[1].abreAs").value("18:00"));

        mockMvc.perform(put("/funcionamento/horario").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dias\":[{\"dia\":8,\"abreAs\":\"18:00\",\"fechaAs\":\"23:00\"}]}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/funcionamento/horario").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.GARCOM))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dias\":[]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void soAGestaoAbreEFecha() throws Exception {
        mockMvc.perform(put("/funcionamento").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.GARCOM))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"aberta\":false}"))
                .andExpect(status().isForbidden());
    }

    private String bearer(Perfil perfil) {
        return "Bearer " + jwtService.gerarToken(new Usuario(UUID.randomUUID(), "usuario", null, perfil, null));
    }
}
