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
import com.pizzaria.service.PontosService;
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
class PontosIntegrationTest extends PostgresIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private com.pizzaria.service.JwtService jwtService;

    private final UUID clienteId = UUID.randomUUID();
    private final UUID pizzaId = UUID.randomUUID();
    private final UUID bordaId = UUID.randomUUID();
    private final UUID calzoneId = UUID.randomUUID();
    private final UUID lataId = UUID.randomUUID();
    private final UUID litroId = UUID.randomUUID();

    @BeforeEach
    void prepararCenario() {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) "
                + "values (?, 'Cliente Pontos', '11977770001', 'CLIENTE', 'Cliente Pontos')", clienteId);
        // No cardápio de pontos: média 400, grande 300 + R$ 30, borda 140, calzone 320, lata 60. O litro fica de fora.
        jdbcTemplate.update("insert into produtos (id, nome, categoria, disponivel, preco_media, preco_grande, "
                + "cardapio_de_pontos) values (?, 'Mussarela', 'Pizza salgada', true, 40.00, 50.00, true)", pizzaId);
        jdbcTemplate.update("insert into produtos (id, nome, preco, categoria, disponivel, cardapio_de_pontos) "
                + "values (?, 'Catupiry', 14.00, 'Bordas Recheadas', true, true)", bordaId);
        jdbcTemplate.update("insert into produtos (id, nome, preco, categoria, disponivel, cardapio_de_pontos) "
                + "values (?, 'Calzone de Frango', 32.00, 'Calzone', true, true)", calzoneId);
        jdbcTemplate.update("insert into produtos (id, nome, preco, categoria, disponivel, cardapio_de_pontos) "
                + "values (?, 'Coca-Cola LT', 6.00, 'Bebidas', true, true)", lataId);
        jdbcTemplate.update("insert into produtos (id, nome, preco, categoria, disponivel) "
                + "values (?, 'Refrigerante 1L', 9.00, 'Bebidas', true)", litroId);
    }

    @AfterEach
    void limpar() {
        jdbcTemplate.update("delete from pontos_movimentos where cliente_id = ?", clienteId);
        jdbcTemplate.update("delete from itens_pedido where pedido_id in (select p.id from pedidos p "
                + "join comandas c on c.id = p.comanda_id where c.cliente_id = ?)", clienteId);
        jdbcTemplate.update("delete from pedidos where comanda_id in (select id from comandas where cliente_id = ?)",
                clienteId);
        jdbcTemplate.update("delete from comandas where cliente_id = ?", clienteId);
        jdbcTemplate.update("delete from produtos where id in (?, ?, ?, ?, ?)", pizzaId, bordaId, calzoneId, lataId,
                litroId);
        jdbcTemplate.update("delete from usuarios where id = ?", clienteId);
    }

    @Test
    void pedidoEntreguePagoRendeUmPontoPorRealSemATaxa() throws Exception {
        consultar().andExpect(jsonPath("$.saldo").value(0));

        // Grande com borda (50 + 14) x 2 + lata 6 = 134,00; a taxa de entrega não conta.
        String pedidoId = criar("[" + pizza("GRANDE", true, 2, false) + "," + item(lataId, 1, false) + "]", "DINHEIRO")
                .andExpect(jsonPath("$.pontosQueRende").value(134))
                .andExpect(jsonPath("$.pontosGanhos").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(pedidoId, "$.id");

        entregar(id, true).andExpect(jsonPath("$.pontosGanhos").value(134));
        consultar().andExpect(jsonPath("$.saldo").value(134)).andExpect(jsonPath("$.venceEm").exists());
    }

    @Test
    void entregueSemPagamentoNaoRendePontos() throws Exception {
        String id = idDe(criar("[" + item(calzoneId, 1, false) + "]", "DINHEIRO"));

        entregar(id, false).andExpect(jsonPath("$.pontosGanhos").doesNotExist());
        consultar().andExpect(jsonPath("$.saldo").value(0));
    }

    @Test
    void trocaItensPorPontosEPagaOsOutrosEmDinheiro() throws Exception {
        ganharPontos(1000);

        // Grande com borda por pontos (300 + 140, mais R$ 30 em dinheiro) + lata por pontos (60) + calzone pago.
        String id = idDe(criar("[" + pizza("GRANDE", true, 1, true) + "," + item(lataId, 1, true) + ","
                + item(calzoneId, 1, false) + "]", "DINHEIRO")
                .andExpect(jsonPath("$.pontosUsados").value(500))
                .andExpect(jsonPath("$.subtotal").value(62.0))
                // Só o pago em dinheiro rende: R$ 30 da grande + R$ 32 do calzone.
                .andExpect(jsonPath("$.pontosQueRende").value(62))
                .andExpect(jsonPath("$.itens[0].pontos").value(440))
                .andExpect(jsonPath("$.itens[0].subtotal").value(30.0)));
        consultar().andExpect(jsonPath("$.saldo").value(500));

        entregar(id, true).andExpect(jsonPath("$.pontosGanhos").value(62));
        consultar().andExpect(jsonPath("$.saldo").value(562));
    }

    @Test
    void trocaSoABordaNumaPizzaPaga() throws Exception {
        ganharPontos(200);

        // Grande paga (50) com a borda por pontos (140): a borda sai do preço e só os R$ 50 rendem.
        criar("[" + pizzaComBordaPorPontos() + "]", "DINHEIRO")
                .andExpect(jsonPath("$.subtotal").value(50.0))
                .andExpect(jsonPath("$.pontosUsados").value(140))
                .andExpect(jsonPath("$.pontosQueRende").value(50))
                .andExpect(jsonPath("$.itens[0].pontosBorda").value(140))
                .andExpect(jsonPath("$.itens[0].pontos").doesNotExist());
        consultar().andExpect(jsonPath("$.saldo").value(60));

        String semBorda = "{\"produtoId\":\"" + pizzaId + "\",\"quantidade\":1,\"tamanho\":\"MEDIA\","
                + "\"sabores\":[\"" + pizzaId + "\"],\"bordaPontos\":true}";
        recusado("[" + semBorda + "]", com.pizzaria.entity.ItemPedido.MENSAGEM_ITEM_SEM_BORDA);
    }

    @Test
    void pedidoTodoEmPontosNaoEsperaPagamentoPix() throws Exception {
        ganharPontos(600);

        String id = idDe(criar("[" + pizza("MEDIA", false, 1, true) + "]", "PIX", true)
                .andExpect(jsonPath("$.status").value("RECEBIDO"))
                .andExpect(jsonPath("$.total").value(0.0))
                .andExpect(jsonPath("$.pontosUsados").value(400)));
        consultar().andExpect(jsonPath("$.saldo").value(200));

        // Entregue sem marcar pago: como não havia nada a pagar, não fica em aberto.
        entregar(id, false);
        String forma = jdbcTemplate.queryForObject("select c.forma_pagamento from comandas c join pedidos p "
                + "on p.comanda_id = c.id where p.id = ?::uuid", String.class, id);
        org.assertj.core.api.Assertions.assertThat(forma).isNotEqualTo("EM_ABERTO");
    }

    @Test
    void cancelarDevolveOsPontos() throws Exception {
        ganharPontos(1000);
        String id = idDe(criar("[" + pizza("GRANDE", false, 1, true) + "," + item(litroId, 1, false) + "]", "PIX")
                .andExpect(jsonPath("$.status").value("AGUARDANDO_PAGAMENTO")));
        // Grande por pontos (300 + R$ 30) e o litro pago: ainda espera o Pix.
        consultar().andExpect(jsonPath("$.saldo").value(700));

        mockMvc.perform(patch("/entrega/pedidos/" + id + "/cancelamento").header(HttpHeaders.AUTHORIZATION, cliente()))
                .andExpect(status().isNoContent());

        consultar().andExpect(jsonPath("$.saldo").value(1000));
    }

    @Test
    void recusaTrocaSemSaldoOuForaDoCardapioDePontos() throws Exception {
        ganharPontos(390);

        recusado("[" + pizza("MEDIA", false, 1, true) + "]", PontosService.MENSAGEM_PONTOS_INSUFICIENTES);
        recusado("[" + pizza("MEDIA", false, 1, false) + "," + item(litroId, 1, true) + "]",
                PontosService.MENSAGEM_ITEM_SEM_TROCA);
        recusado("[" + item(calzoneId, 2, true) + "]", com.pizzaria.entity.ItemPedido.MENSAGEM_PONTOS_UMA_UNIDADE);
        consultar().andExpect(jsonPath("$.saldo").value(390));
    }

    @Test
    void tresPedidosEntreguesNosUltimosMesesViramPrata() throws Exception {
        consultar().andExpect(jsonPath("$.nivel.nome").value("Bronze"));
        for (int vez = 0; vez < 3; vez++) {
            entregar(idDe(criar("[" + item(calzoneId, 1, false) + "]", "DINHEIRO")), true);
        }
        consultar().andExpect(jsonPath("$.nivel.nome").value("Prata"))
                .andExpect(jsonPath("$.nivel.pedidos").value(3))
                .andExpect(jsonPath("$.nivel.proximo").value("Ouro"))
                .andExpect(jsonPath("$.nivel.pedidosDoProximo").value(9));

        // Calzone de 32,00 no Prata: 32 x 1,25 = 40 pontos.
        String id = idDe(criar("[" + item(calzoneId, 1, false) + "]", "DINHEIRO")
                .andExpect(jsonPath("$.pontosQueRende").value(40)));
        entregar(id, true).andExpect(jsonPath("$.pontosGanhos").value(40));
    }

    /** Pedido pago e entregue de calzones que rende exatamente estes pontos (múltiplos de 32 + resto em latas). */
    private void ganharPontos(int pontos) throws Exception {
        int calzones = pontos / 32;
        int latas = (pontos % 32) / 6;
        int resto = pontos - calzones * 32 - latas * 6;
        StringBuilder itens = new StringBuilder("[" + item(calzoneId, calzones, false));
        if (latas > 0) {
            itens.append(",").append(item(lataId, latas, false));
        }
        itens.append("]");
        String id = idDe(criar(itens.toString(), "DINHEIRO"));
        entregar(id, true);
        if (resto > 0) {
            jdbcTemplate.update("update pontos_movimentos set pontos = pontos + ? where pedido_id = ?::uuid", resto, id);
        }
    }

    private void recusado(String itens, String mensagem) throws Exception {
        criar(itens, "DINHEIRO", false, status().isUnprocessableEntity()).andExpect(jsonPath("$.mensagem").value(mensagem));
    }

    private ResultActions criar(String itens, String pagamento) throws Exception {
        return criar(itens, pagamento, false);
    }

    private ResultActions criar(String itens, String pagamento, boolean retirada) throws Exception {
        return criar(itens, pagamento, retirada, status().isCreated());
    }

    private ResultActions criar(String itens, String pagamento, boolean retirada,
            org.springframework.test.web.servlet.ResultMatcher esperado) throws Exception {
        String entrega = retirada ? "\"retirada\":true"
                : "\"endereco\":{\"rua\":\"Rua das Flores\",\"numero\":\"100\",\"bairro\":\"Centro\"}";
        return mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, cliente())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itens\":" + itens + "," + entrega + ",\"pagamento\":\"" + pagamento + "\"}"))
                .andExpect(esperado);
    }

    private ResultActions entregar(String pedidoId, boolean pago) throws Exception {
        jdbcTemplate.update("update pedidos set status = 'PRONTO' where id = ?::uuid", pedidoId);
        return mockMvc.perform(patch("/entrega/pedidos/" + pedidoId + "/entregue")
                        .header(HttpHeaders.AUTHORIZATION, admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"pago\":" + pago + "}"))
                .andExpect(status().isOk());
    }

    private ResultActions consultar() throws Exception {
        return mockMvc.perform(get("/entrega/pontos").header(HttpHeaders.AUTHORIZATION, cliente()))
                .andExpect(status().isOk());
    }

    private String pizza(String tamanho, boolean borda, int quantidade, boolean pontos) {
        return "{\"produtoId\":\"" + pizzaId + "\",\"quantidade\":" + quantidade + ",\"tamanho\":\"" + tamanho
                + "\",\"sabores\":[\"" + pizzaId + "\"]" + (borda ? ",\"bordaId\":\"" + bordaId + "\"" : "")
                + ",\"pontos\":" + pontos + "}";
    }

    private String pizzaComBordaPorPontos() {
        return "{\"produtoId\":\"" + pizzaId + "\",\"quantidade\":1,\"tamanho\":\"GRANDE\",\"sabores\":[\""
                + pizzaId + "\"],\"bordaId\":\"" + bordaId + "\",\"pontos\":false,\"bordaPontos\":true}";
    }

    private static String item(UUID produtoId, int quantidade, boolean pontos) {
        return "{\"produtoId\":\"" + produtoId + "\",\"quantidade\":" + quantidade + ",\"pontos\":" + pontos + "}";
    }

    private static String idDe(ResultActions resultado) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String cliente() {
        return "Bearer " + jwtService.gerarToken(new Usuario(clienteId, "Cliente Pontos", "11977770001", Perfil.CLIENTE, null));
    }

    private String admin() {
        return "Bearer " + jwtService.gerarToken(new Usuario(UUID.randomUUID(), "admin", null, Perfil.ADMIN, null));
    }
}
