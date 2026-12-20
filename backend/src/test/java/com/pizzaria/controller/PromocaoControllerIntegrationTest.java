package com.pizzaria.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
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
class PromocaoControllerIntegrationTest extends PostgresIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    private final UUID pizzaId = UUID.randomUUID();
    private final UUID bebidaId = UUID.randomUUID();
    private final UUID clienteId = UUID.randomUUID();

    @BeforeEach
    void prepararCenario() {
        jdbcTemplate.update("insert into produtos (id, nome, categoria, disponivel, preco_media, preco_grande) "
                + "values (?, 'Mussarela', 'Pizza salgada', true, 40.00, 50.00)", pizzaId);
        jdbcTemplate.update("insert into produtos (id, nome, preco, categoria, disponivel) "
                + "values (?, 'Refrigerante 2L', 9.00, 'Bebidas', true)", bebidaId);
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) "
                + "values (?, 'Cliente', '11988887777', 'CLIENTE', 'Cliente')", clienteId);
    }

    @AfterEach
    void limpar() {
        jdbcTemplate.update("delete from itens_pedido where pedido_id in (select p.id from pedidos p "
                + "join comandas c on c.id = p.comanda_id where c.cliente_id = ?)", clienteId);
        jdbcTemplate.update("delete from pedidos where comanda_id in (select id from comandas where cliente_id = ?)",
                clienteId);
        jdbcTemplate.update("delete from comandas where cliente_id = ?", clienteId);
        jdbcTemplate.update("delete from promocoes");
        jdbcTemplate.update("delete from produtos where id in (?, ?)", pizzaId, bebidaId);
        jdbcTemplate.update("delete from usuarios where id = ?", clienteId);
    }

    @Test
    void gestaoCriaEAtivaComboEClientePedeComPrecoDaPromocao() throws Exception {
        String corpo = "{\"nome\":\"Combo G\",\"descricao\":\"Pizza G e refri\",\"preco\":49.90,\"itens\":["
                + "{\"produtoId\":\"" + pizzaId + "\",\"tamanho\":\"GRANDE\",\"quantidade\":1},"
                + "{\"produtoId\":\"" + bebidaId + "\",\"quantidade\":1}]}";
        String criada = mockMvc.perform(post("/promocoes").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ativa").value(false))
                .andExpect(jsonPath("$.precoNormal").value(59.0))
                .andReturn().getResponse().getContentAsString();
        String promocaoId = JsonPath.read(criada, "$.id");

        mockMvc.perform(get("/promocoes/ativas")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));

        String pedido = "{\"itens\":[],\"promocoes\":[{\"promocaoId\":\"" + promocaoId + "\",\"quantidade\":2}],"
                + "\"pagamento\":\"DINHEIRO\",\"retirada\":true}";
        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.CLIENTE))
                        .contentType(MediaType.APPLICATION_JSON).content(pedido))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(patch("/promocoes/" + promocaoId + "/ativa").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ativa\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativa").value(true));

        mockMvc.perform(get("/promocoes/ativas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nome").value("Combo G"))
                .andExpect(jsonPath("$[0].itens[0].tamanho").value("GRANDE"));

        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.CLIENTE))
                        .contentType(MediaType.APPLICATION_JSON).content(pedido))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(99.8))
                .andExpect(jsonPath("$.itens[0].promocao").value("Combo G"));
    }

    @Test
    void comboComSaborAEscolhaPedeOSaborDoCliente() throws Exception {
        String corpo = "{\"nome\":\"Pizza M + refri\",\"preco\":39.90,\"itens\":["
                + "{\"categoria\":\"Pizza salgada\",\"tamanho\":\"MEDIA\",\"quantidade\":1},"
                + "{\"produtoId\":\"" + bebidaId + "\",\"quantidade\":1}]}";
        String criada = mockMvc.perform(post("/promocoes").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.itens[0].generico").value(true))
                .andExpect(jsonPath("$.itens[0].categoria").value("Pizza salgada"))
                .andReturn().getResponse().getContentAsString();
        String promocaoId = JsonPath.read(criada, "$.id");
        mockMvc.perform(patch("/promocoes/" + promocaoId + "/ativa").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ativa\":true}"))
                .andExpect(status().isOk());

        String semEscolha = "{\"itens\":[],\"promocoes\":[{\"promocaoId\":\"" + promocaoId + "\",\"quantidade\":1}],"
                + "\"pagamento\":\"DINHEIRO\",\"retirada\":true}";
        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.CLIENTE))
                        .contentType(MediaType.APPLICATION_JSON).content(semEscolha))
                .andExpect(status().isUnprocessableEntity());

        String saborErrado = semEscolha.replace("\"quantidade\":1}]", "\"quantidade\":1,\"escolhas\":[{\"posicao\":0,"
                + "\"produtoIds\":[\"" + bebidaId + "\"]}]}]");
        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.CLIENTE))
                        .contentType(MediaType.APPLICATION_JSON).content(saborErrado))
                .andExpect(status().isUnprocessableEntity());

        String comEscolha = semEscolha.replace("\"quantidade\":1}]", "\"quantidade\":1,\"escolhas\":[{\"posicao\":0,"
                + "\"produtoIds\":[\"" + pizzaId + "\"]}]}]");
        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.CLIENTE))
                        .contentType(MediaType.APPLICATION_JSON).content(comEscolha))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(39.9))
                .andExpect(jsonPath("$.itens[0].promocao").value("Pizza M + refri"));
    }

    @Test
    void soAGestaoCadastraPromocoes() throws Exception {
        mockMvc.perform(get("/promocoes").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.CLIENTE)))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/promocoes").header(HttpHeaders.AUTHORIZATION, bearer(Perfil.GARCOM))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"X\",\"preco\":10,\"itens\":[{\"produtoId\":\"" + bebidaId
                                + "\",\"quantidade\":1}]}"))
                .andExpect(status().isForbidden());
    }

    private String bearer(Perfil perfil) {
        UUID id = perfil == Perfil.CLIENTE ? clienteId : UUID.randomUUID();
        return "Bearer " + jwtService.gerarToken(new Usuario(id, "usuario", null, perfil, null));
    }
}
