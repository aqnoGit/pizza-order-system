package com.pizzaria.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pizzaria.PostgresIntegrationTest;
import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import com.pizzaria.service.JwtService;
import java.util.Base64;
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
import org.springframework.test.web.servlet.ResultActions;

@AutoConfigureMockMvc
class FotoVitrineControllerIntegrationTest extends PostgresIntegrationTest {

    /** Cabeçalho de um WebP qualquer: basta para reconhecer o formato. */
    private static final byte[] WEBP = "RIFF\0\0\0\0WEBPVP8 conteudo".getBytes();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ObjectMapper json;

    private final UUID adminId = UUID.randomUUID();

    @BeforeEach
    @AfterEach
    void limpar() {
        jdbcTemplate.update("delete from fotos_vitrine");
    }

    @Test
    void adminAdicionaOrdenaERemoveEOClienteVeAsFotos() throws Exception {
        String primeira = id(adicionar("CARROSSEL", WEBP, Perfil.ADMIN).andExpect(status().isCreated()));
        String segunda = id(adicionar("CARROSSEL", WEBP, Perfil.ADMIN).andExpect(status().isCreated()));

        mockMvc.perform(put("/vitrine/fotos/ordem").header(HttpHeaders.AUTHORIZATION, token(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[\"" + segunda + "\",\"" + primeira + "\"]}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/vitrine/fotos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(segunda))
                .andExpect(jsonPath("$[1].id").value(primeira));

        mockMvc.perform(get("/vitrine/fotos/" + primeira))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/webp"))
                .andExpect(content().bytes(WEBP))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, org.hamcrest.Matchers.containsString("immutable")));

        mockMvc.perform(delete("/vitrine/fotos/" + primeira).header(HttpHeaders.AUTHORIZATION, token(Perfil.ADMIN)))
                .andExpect(status().isNoContent());
        assertThat(quantidade("CARROSSEL")).isEqualTo(1);
    }

    @Test
    void aAberturaTemUmaFotoSo() throws Exception {
        adicionar("ABERTURA", WEBP, Perfil.ADMIN).andExpect(status().isCreated());
        String nova = id(adicionar("ABERTURA", WEBP, Perfil.ADMIN).andExpect(status().isCreated()));

        assertThat(quantidade("ABERTURA")).isEqualTo(1);
        mockMvc.perform(get("/vitrine/fotos")).andExpect(jsonPath("$[0].id").value(nova));
    }

    @Test
    void ajustaOTamanhoEAAlturaDaLogoDaAbertura() throws Exception {
        String corpo = "{\"local\":\"ABERTURA\",\"logoLargura\":30,\"logoTopo\":8,\"imagem\":\"data:image/webp;base64,"
                + Base64.getEncoder().encodeToString(WEBP) + "\"}";
        String id = id(mockMvc.perform(post("/vitrine/fotos").header(HttpHeaders.AUTHORIZATION, token(Perfil.ADMIN))
                .contentType(MediaType.APPLICATION_JSON).content(corpo)).andExpect(status().isCreated()));

        mockMvc.perform(put("/vitrine/fotos/" + id + "/logo").header(HttpHeaders.AUTHORIZATION, token(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"logoLargura\":45,\"logoTopo\":60}"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/vitrine/fotos"))
                .andExpect(jsonPath("$[0].logoLargura").value(45))
                .andExpect(jsonPath("$[0].logoTopo").value(60));

        mockMvc.perform(put("/vitrine/fotos/" + id + "/logo").header(HttpHeaders.AUTHORIZATION, token(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"logoLargura\":200,\"logoTopo\":60}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void recusaArquivoQueNaoEImagem() throws Exception {
        adicionar("CARROSSEL", "<script>alert(1)</script>".getBytes(), Perfil.ADMIN)
                .andExpect(status().isUnprocessableEntity());
        assertThat(quantidade("CARROSSEL")).isZero();
    }

    @Test
    void enderecoInexistenteResponde404ENao401() throws Exception {
        mockMvc.perform(get("/nao-existe").header(HttpHeaders.AUTHORIZATION, token(Perfil.ADMIN)))
                .andExpect(status().isNotFound());
    }

    @Test
    void soOAdminMudaAsFotos() throws Exception {
        adicionar("CARROSSEL", WEBP, Perfil.DELIVERY).andExpect(status().isForbidden());
        mockMvc.perform(post("/vitrine/fotos").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions adicionar(String local, byte[] imagem, Perfil perfil) throws Exception {
        String corpo = "{\"local\":\"" + local + "\",\"imagem\":\"data:image/webp;base64,"
                + Base64.getEncoder().encodeToString(imagem) + "\"}";
        return mockMvc.perform(post("/vitrine/fotos").header(HttpHeaders.AUTHORIZATION, token(perfil))
                .contentType(MediaType.APPLICATION_JSON).content(corpo));
    }

    private String id(ResultActions resultado) throws Exception {
        JsonNode corpo = json.readTree(resultado.andReturn().getResponse().getContentAsString());
        return corpo.get("id").asText();
    }

    private Integer quantidade(String local) {
        return jdbcTemplate.queryForObject("select count(*) from fotos_vitrine where local = ?", Integer.class, local);
    }

    private String token(Perfil perfil) {
        return "Bearer " + jwtService.gerarToken(new Usuario(adminId, "admin fotos", "11900000081", perfil, null));
    }
}
