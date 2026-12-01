package com.pizzaria.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
import org.springframework.test.web.servlet.MvcResult;

@AutoConfigureMockMvc
class EntregaControllerIntegrationTest extends PostgresIntegrationTest {

    private static final String TELEFONE_CLIENTE = "11988880001";
    private static final String TELEFONE_OUTRO = "11988880002";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    private final UUID produtoId = UUID.randomUUID();
    private final UUID clienteId = UUID.randomUUID();
    private final UUID outroClienteId = UUID.randomUUID();

    @BeforeEach
    void prepararCenario() {
        jdbcTemplate.update(
                "insert into produtos (id, nome, preco, categoria, disponivel) values (?, 'Calabresa', 42.50, 'PIZZA', true)",
                produtoId);
    }

    @AfterEach
    void limpar() {
        jdbcTemplate.update("delete from itens_pedido where pedido_id in (select p.id from pedidos p "
                + "join comandas c on c.id = p.comanda_id where c.cliente_id in (?, ?))", clienteId, outroClienteId);
        jdbcTemplate.update("delete from pedidos where comanda_id in (select id from comandas where cliente_id in (?, ?))",
                clienteId, outroClienteId);
        jdbcTemplate.update("delete from comandas where cliente_id in (?, ?)", clienteId, outroClienteId);
        jdbcTemplate.update("delete from produtos where id = ?", produtoId);
        jdbcTemplate.update("delete from usuarios where id in (?, ?)", clienteId, outroClienteId);
    }

    @Test
    void clienteFazPedidoDeDeliveryEAcompanhaSomenteOProprio() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Cliente')",
                clienteId, TELEFONE_CLIENTE);
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Outro', ?, 'CLIENTE', 'Outro')",
                outroClienteId, TELEFONE_OUTRO);

        MvcResult criado = mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECEBIDO"))
                .andExpect(jsonPath("$.subtotal").value(85.0))
                .andExpect(jsonPath("$.taxa").value(5.0))
                .andExpect(jsonPath("$.total").value(90.0))
                .andExpect(jsonPath("$.endereco").value("Rua das Flores, 100 - Centro (Ap 2)"))
                .andExpect(jsonPath("$.itens[0].quantidade").value(2))
                .andReturn();
        String pedidoId = com.jayway.jsonpath.JsonPath.read(criado.getResponse().getContentAsString(), "$.id");

        mockMvc.perform(get("/entrega/pedidos/" + pedidoId).header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(pedidoId));

        mockMvc.perform(get("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(pedidoId));

        mockMvc.perform(get("/entrega/pedidos/" + pedidoId).header(HttpHeaders.AUTHORIZATION, bearer(outroClienteId)))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/entrega/pedidos/" + pedidoId + "/entregue")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(status().isForbidden());
    }

    @Test
    void retiradaNaoPedeEnderecoNemCobraTaxa() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Cliente')",
                clienteId, TELEFONE_CLIENTE);

        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itens\":[{\"produtoId\":\"" + produtoId + "\",\"quantidade\":1}],"
                                + "\"pagamento\":\"PIX\",\"retirada\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.retirada").value(true))
                .andExpect(jsonPath("$.endereco").doesNotExist())
                .andExpect(jsonPath("$.taxa").value(0.0))
                .andExpect(jsonPath("$.total").value(42.5));

        mockMvc.perform(get("/pedidos/fila").header(HttpHeaders.AUTHORIZATION, bearerCozinha()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.numeroMesa == null && @.retirada == true)]").isNotEmpty());
    }

    @Test
    void entregaSemEnderecoERecusada() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Cliente')",
                clienteId, TELEFONE_CLIENTE);

        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itens\":[{\"produtoId\":\"" + produtoId + "\",\"quantidade\":1}],"
                                + "\"pagamento\":\"PIX\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cadastroDeClienteDevolveTokenUtilizavel() throws Exception {
        mockMvc.perform(post("/auth/cliente/cadastro").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Maria\",\"telefone\":\"(11) 98888-0003\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        jdbcTemplate.update("delete from usuarios where telefone = ?", "11988880003");
    }

    private String bearer(UUID usuarioId) {
        Usuario usuario = new Usuario(usuarioId, "cliente", null, Perfil.CLIENTE, null);
        return "Bearer " + jwtService.gerarToken(usuario);
    }

    private String bearerCozinha() {
        return "Bearer " + jwtService.gerarToken(new Usuario(UUID.randomUUID(), "cozinha", null, Perfil.COZINHA, null));
    }

    private String corpo() {
        return "{\"itens\":[{\"produtoId\":\"" + produtoId + "\",\"quantidade\":2}],"
                + "\"endereco\":{\"rua\":\"Rua das Flores\",\"numero\":\"100\",\"bairro\":\"Centro\",\"complemento\":\"Ap 2\"},"
                + "\"pagamento\":\"PIX\",\"observacao\":\"sem cebola\"}";
    }
}
