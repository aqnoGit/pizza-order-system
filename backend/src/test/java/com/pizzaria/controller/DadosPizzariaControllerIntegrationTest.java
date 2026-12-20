package com.pizzaria.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
class DadosPizzariaControllerIntegrationTest extends PostgresIntegrationTest {

    private static final String DADOS_NOVOS = "{\"rua\":\"Rua A\",\"numero\":\"10\",\"bairro\":\"Centro\","
            + "\"cidade\":\"Serrinha\",\"estado\":\"ba\",\"whatsapp\":\"5574988887777\",\"taxaEntrega\":7.50}";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    @AfterEach
    void restaurar() {
        jdbcTemplate.update("update dados_pizzaria set rua = 'R. Professora Cliencina Rios', numero = '229', bairro = 'Centro', "
                + "cidade = 'Várzea do Poço', estado = 'BA', "
                + "whatsapp = '5574999271239', taxa_entrega = 5.00 where id = 1");
    }

    @Test
    void qualquerUmLeEAGestaoAltera() throws Exception {
        mockMvc.perform(get("/pizzaria")).andExpect(status().isOk()).andExpect(jsonPath("$.taxaEntrega").exists());

        mockMvc.perform(put("/pizzaria").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content(DADOS_NOVOS))
                .andExpect(status().isOk());

        mockMvc.perform(get("/pizzaria"))
                .andExpect(jsonPath("$.nome").value("Pede Pizza"))
                .andExpect(jsonPath("$.endereco").value("Rua A, 10 - Centro, Serrinha - BA"))
                .andExpect(jsonPath("$.whatsapp").value("5574988887777"))
                .andExpect(jsonPath("$.taxaEntrega").value(7.5));
    }

    @Test
    void recusaWhatsappInvalidoETaxaNegativa() throws Exception {
        mockMvc.perform(put("/pizzaria").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(DADOS_NOVOS.replace("5574988887777", "74988887777")))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/pizzaria").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content(DADOS_NOVOS.replace("7.50", "-1")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void soAGestaoAltera() throws Exception {
        mockMvc.perform(put("/pizzaria").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.GARCOM))
                        .contentType(MediaType.APPLICATION_JSON).content(DADOS_NOVOS))
                .andExpect(status().isForbidden());
    }

    private String bearer(Perfil perfil) {
        return "Bearer " + jwtService.gerarToken(new Usuario(UUID.randomUUID(), "usuario", null, perfil, null));
    }
}
