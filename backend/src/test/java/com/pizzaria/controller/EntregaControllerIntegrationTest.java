package com.pizzaria.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pizzaria.PostgresIntegrationTest;
import com.pizzaria.entity.Perfil;
import com.pizzaria.entity.Usuario;
import com.pizzaria.service.EntregaService;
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
    private final UUID pizzaId = UUID.randomUUID();
    private final UUID bordaId = UUID.randomUUID();
    private final UUID bebidaId = UUID.randomUUID();

    @BeforeEach
    void prepararCenario() {
        jdbcTemplate.update(
                "insert into produtos (id, nome, preco, categoria, disponivel) values (?, 'Calabresa', 42.50, 'PIZZA', true)",
                produtoId);
        jdbcTemplate.update("insert into produtos (id, nome, categoria, disponivel, preco_media, preco_grande) "
                + "values (?, 'Mussarela', 'Pizza salgada', true, 40.00, 50.00)", pizzaId);
        jdbcTemplate.update("insert into produtos (id, nome, preco, categoria, disponivel) "
                + "values (?, 'Catupiry', 5.00, 'Bordas Recheadas', true)", bordaId);
        jdbcTemplate.update("insert into produtos (id, nome, preco, categoria, disponivel) "
                + "values (?, 'Refrigerante', 9.00, 'Bebidas', true)", bebidaId);
    }

    @AfterEach
    void limpar() {
        jdbcTemplate.update("delete from pontos_movimentos where cliente_id in (?, ?)", clienteId, outroClienteId);
        jdbcTemplate.update("delete from itens_pedido where pedido_id in (select p.id from pedidos p "
                + "join comandas c on c.id = p.comanda_id where c.cliente_id in (?, ?))", clienteId, outroClienteId);
        jdbcTemplate.update("delete from pedidos where comanda_id in (select id from comandas where cliente_id in (?, ?))",
                clienteId, outroClienteId);
        jdbcTemplate.update("delete from comandas where cliente_id in (?, ?)", clienteId, outroClienteId);
        jdbcTemplate.update("delete from produtos where id in (?, ?, ?, ?)", produtoId, pizzaId, bordaId, bebidaId);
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
                .andExpect(jsonPath("$.status").value("AGUARDANDO_PAGAMENTO"))
                .andExpect(jsonPath("$.subtotal").value(85.0))
                .andExpect(jsonPath("$.taxa").value(5.0))
                .andExpect(jsonPath("$.total").value(90.0))
                .andExpect(jsonPath("$.endereco").value("Rua das Flores, 100 - Centro · Ref.: Ap 2"))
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
                                + "\"pagamento\":\"DINHEIRO\",\"retirada\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECEBIDO"))
                .andExpect(jsonPath("$.retirada").value(true))
                .andExpect(jsonPath("$.endereco").doesNotExist())
                .andExpect(jsonPath("$.taxa").value(0.0))
                .andExpect(jsonPath("$.total").value(42.5));

        mockMvc.perform(get("/pedidos/fila").header(HttpHeaders.AUTHORIZATION, bearerCozinha()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.numeroMesa == null && @.retirada == true)]").isNotEmpty());
    }

    @Test
    void pedidoSoDeBebidaERecusado() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Cliente')",
                clienteId, TELEFONE_CLIENTE);

        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itens\":[{\"produtoId\":\"" + bebidaId + "\",\"quantidade\":2}],"
                                + "\"pagamento\":\"PIX\",\"retirada\":true}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.mensagem").value(EntregaService.MENSAGEM_SO_BEBIDAS));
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

    @Test
    void adminVeEntregasERetiradasEConfirmaGuardandoAsObservacoes() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String entrega = "{\"itens\":[{\"produtoId\":\"" + pizzaId + "\",\"quantidade\":1,\"tamanho\":\"MEDIA\","
                + "\"sabores\":[\"" + pizzaId + "\"],\"bordaId\":\"" + bordaId + "\",\"observacao\":\"sem cebola\"},"
                + "{\"produtoId\":\"" + produtoId + "\",\"quantidade\":1}],"
                + "\"endereco\":{\"rua\":\"Rua A\",\"numero\":\"1\",\"bairro\":\"Centro\"},"
                + "\"pagamento\":\"DINHEIRO\",\"observacao\":\"tocar campainha\"}";
        String pedidoEntrega = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON).content(entrega))
                .andExpect(status().isCreated()).andReturn());
        String pedidoRetirada = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itens\":[{\"produtoId\":\"" + produtoId + "\",\"quantidade\":2,\"observacao\":\"gelada\"},"
                                + "{\"produtoId\":\"" + bebidaId + "\",\"quantidade\":1}],"
                                + "\"pagamento\":\"PIX\",\"retirada\":true}"))
                .andExpect(status().isCreated()).andReturn());
        jdbcTemplate.update("update pedidos set status = 'PRONTO' where id in (?::uuid, ?::uuid)", pedidoEntrega, pedidoRetirada);

        mockMvc.perform(get("/entregas").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == '" + pedidoEntrega + "')].retirada").value(false))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoEntrega + "')].pizzasMedias").value(1))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoEntrega + "')].pizzasGrandes").value(0))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoEntrega + "')].cliente").value("Ana Souza"))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoEntrega + "')].pizzas[0].descricao")
                        .value("1x M · Mussarela · Borda Catupiry"))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoEntrega + "')].pizzas[0].observacao").value("sem cebola"))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoRetirada + "')].retirada").value(true))
                // Filtra pelo item (não pela posição): o banco não garante a ordem dos itens.
                .andExpect(jsonPath("$[?(@.id == '" + pedidoRetirada + "')].outros[?(@.bebida == false)].observacao")
                        .value("gelada"))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoRetirada + "')].outros[?(@.bebida == true)].descricao")
                        .value("1x Refrigerante"))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoRetirada + "')].outros[?(@.bebida == false)].descricao")
                        .value("2x Calabresa"));

        mockMvc.perform(patch("/entrega/pedidos/" + pedidoEntrega + "/entregue")
                        .header(HttpHeaders.AUTHORIZATION, bearerAdmin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"observacao\":\"deixado na portaria\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/entrega/pedidos/" + pedidoRetirada + "/entregue")
                        .header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(status().isOk());

        org.assertj.core.api.Assertions.assertThat(observacaoDaComanda(pedidoEntrega))
                .isEqualTo("tocar campainha | Entrega: deixado na portaria");
        org.assertj.core.api.Assertions.assertThat(observacaoDaComanda(pedidoRetirada)).isNull();
    }

    @Test
    void pedidoPixSoChegaNaCozinhaDepoisQueOAdminConfirmaOPagamento() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String pedidoId = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo()))
                .andExpect(status().isCreated()).andReturn());
        String doPedido = "$[?(@.pedido.id == '" + pedidoId + "')]";
        String naFila = "$[?(@.id == '" + pedidoId + "')]";

        mockMvc.perform(get("/pedidos/fila").header(HttpHeaders.AUTHORIZATION, bearerCozinha()))
                .andExpect(jsonPath(naFila).isEmpty());
        mockMvc.perform(patch("/pedidos/" + pedidoId + "/status").header(HttpHeaders.AUTHORIZATION, bearerCozinha())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"REGISTRADO\"}"))
                .andExpect(status().isConflict());
        mockMvc.perform(patch("/entregas/" + pedidoId + "/pagamento")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/entregas/" + pedidoId + "/pagamento")
                        .header(HttpHeaders.AUTHORIZATION, bearerCozinha()))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/entregas/" + pedidoId + "/confirmacao-enviada")
                        .header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(status().isConflict());
        mockMvc.perform(get("/entregas/pagamentos").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath(doPedido + ".pago").value(false))
                .andExpect(jsonPath(doPedido + ".cliente").value("Ana Souza"))
                .andExpect(jsonPath(doPedido + ".telefone").value(TELEFONE_CLIENTE));

        mockMvc.perform(patch("/entregas/" + pedidoId + "/pagamento").header(HttpHeaders.AUTHORIZATION, bearerAdmin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"observacao\":\"" + "x".repeat(201) + "\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/entregas/" + pedidoId + "/pagamento").header(HttpHeaders.AUTHORIZATION, bearerAdmin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"observacao\":\"caiu no Nubank\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.observacaoPagamento").value("caiu no Nubank"))
                .andExpect(jsonPath("$.pedido.observacao").value("sem cebola"))
                .andExpect(jsonPath("$.pago").value(true))
                .andExpect(jsonPath("$.pedido.status").value("RECEBIDO"));
        mockMvc.perform(patch("/entregas/" + pedidoId + "/pagamento").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(status().isConflict());
        mockMvc.perform(get("/pedidos/fila").header(HttpHeaders.AUTHORIZATION, bearerCozinha()))
                .andExpect(jsonPath(naFila).isNotEmpty());
        mockMvc.perform(get("/entregas/pagamentos").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(jsonPath(doPedido + ".pago").value(true));

        mockMvc.perform(patch("/entregas/" + pedidoId + "/confirmacao-enviada")
                        .header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/entregas/pagamentos").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(jsonPath(doPedido).isEmpty());
    }

    @Test
    void aceitaEnderecoSemNumero() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);

        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo().replace("\"numero\":\"100\"", "\"numero\":\"\"")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.endereco").value("Rua das Flores, s/n - Centro · Ref.: Ap 2"));
    }

    @Test
    void cancelaOPedidoQueAindaNaoFoiPago() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String pedidoId = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo())).andReturn());
        String cancelamento = "/entregas/" + pedidoId + "/cancelamento";
        String delivery = "Bearer " + jwtService.gerarToken(
                new Usuario(UUID.randomUUID(), "delivery", null, Perfil.DELIVERY, null));

        mockMvc.perform(patch(cancelamento).header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch(cancelamento).header(HttpHeaders.AUTHORIZATION, delivery))
                .andExpect(status().isNoContent());

        mockMvc.perform(patch(cancelamento).header(HttpHeaders.AUTHORIZATION, delivery))
                .andExpect(status().isConflict());
        mockMvc.perform(patch("/entregas/" + pedidoId + "/pagamento").header(HttpHeaders.AUTHORIZATION, delivery))
                .andExpect(status().isConflict());
        mockMvc.perform(get("/entregas/pagamentos").header(HttpHeaders.AUTHORIZATION, delivery))
                .andExpect(jsonPath("$[?(@.pedido.id == '" + pedidoId + "')]").isEmpty());
        mockMvc.perform(get("/pedidos/fila").header(HttpHeaders.AUTHORIZATION, bearerCozinha()))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoId + "')]").isEmpty());
        mockMvc.perform(get("/entrega/pedidos/" + pedidoId).header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(jsonPath("$.status").value("CANCELADO"));
        org.assertj.core.api.Assertions.assertThat(jdbcTemplate.queryForMap("select c.status, c.caixa_id from comandas c "
                        + "join pedidos p on p.comanda_id = c.id where p.id = ?::uuid", pedidoId))
                .containsEntry("status", "FECHADA").containsEntry("caixa_id", null);
    }

    @Test
    void clienteCancelaOProprioPedidoAteAConfirmacaoDoPagamento() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String desistiu = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                .contentType(MediaType.APPLICATION_JSON).content(corpo())).andReturn());
        String pago = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                .contentType(MediaType.APPLICATION_JSON).content(corpo())).andReturn());
        mockMvc.perform(patch("/entregas/" + pago + "/pagamento").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/entrega/pedidos/" + desistiu + "/cancelamento")
                        .header(HttpHeaders.AUTHORIZATION, bearer(UUID.randomUUID())))
                .andExpect(status().isNotFound());
        mockMvc.perform(patch("/entrega/pedidos/" + pago + "/cancelamento")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(status().isConflict());
        mockMvc.perform(patch("/entrega/pedidos/" + desistiu + "/cancelamento")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/entrega/pedidos/" + desistiu).header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(jsonPath("$.status").value("CANCELADO"));
        mockMvc.perform(get("/entrega/pedidos/" + pago).header(HttpHeaders.AUTHORIZATION, bearer(clienteId)))
                .andExpect(jsonPath("$.status").value("RECEBIDO"));
    }

    @Test
    void pedidoNoCartaoTambemEsperaAConfirmacaoDoPagamento() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);

        String pedidoId = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo().replace("PIX", "CARTAO")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("AGUARDANDO_PAGAMENTO")).andReturn());

        mockMvc.perform(get("/pedidos/fila").header(HttpHeaders.AUTHORIZATION, bearerCozinha()))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoId + "')]").isEmpty());
        mockMvc.perform(get("/entregas/pagamentos").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(jsonPath("$[?(@.pedido.id == '" + pedidoId + "')].pedido.pagamento").value("CARTAO"));
    }

    @Test
    void cartaoNaMaquininhaVaiDiretoParaACozinhaEAvisaQuemEntrega() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String maquininha = corpo().replace("\"pagamento\":\"PIX\"", "\"pagamento\":\"CARTAO\",\"cartaoNaEntrega\":true");

        String pedidoId = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON).content(maquininha))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECEBIDO"))
                .andExpect(jsonPath("$.cartaoNaEntrega").value(true)).andReturn());

        mockMvc.perform(get("/entregas/pagamentos").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(jsonPath("$[?(@.pedido.id == '" + pedidoId + "')]").isEmpty());
        jdbcTemplate.update("update pedidos set status = 'PRONTO' where id = ?::uuid", pedidoId);
        mockMvc.perform(get("/entregas").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoId + "')].cartaoNaEntrega").value(true))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoId + "')].pago").value(false));
    }

    @Test
    void maquininhaSoValeParaCartao() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String pixNaMaquininha = corpo().replace("\"pagamento\":\"PIX\"", "\"pagamento\":\"PIX\",\"cartaoNaEntrega\":true");

        mockMvc.perform(post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                        .contentType(MediaType.APPLICATION_JSON).content(pixNaMaquininha))
                .andExpect(status().isBadRequest());
    }

    @Test
    void trocoVaiJuntoDoPedidoEmDinheiroEPrecisaCobrirOTotal() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String dinheiro = corpo().replace("PIX", "DINHEIRO");

        String pedidoId = idDoPedido(mockMvc.perform(pedidoCom(dinheiro, "100"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.trocoPara").value(100)).andReturn());
        jdbcTemplate.update("update pedidos set status = 'PRONTO' where id = ?::uuid", pedidoId);
        mockMvc.perform(get("/entregas").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(jsonPath("$[?(@.id == '" + pedidoId + "')].trocoPara").value(100.0));

        mockMvc.perform(pedidoCom(dinheiro, "90")).andExpect(status().isUnprocessableEntity());
        mockMvc.perform(pedidoCom(corpo(), "100")).andExpect(status().isUnprocessableEntity());
        mockMvc.perform(pedidoCom(dinheiro, "-5")).andExpect(status().isBadRequest());
    }

    @Test
    void entregaSemPagamentoFicaEmAbertoNoCaixaESoQuandoNaoFoiPagaAntes() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String naoPago = idDoPedido(mockMvc.perform(pedidoCom(corpo().replace("PIX", "DINHEIRO"), "100")).andReturn());
        String pago = idDoPedido(mockMvc.perform(pedidoCom(corpo().replace("PIX", "DINHEIRO"), "100")).andReturn());
        String pixConfirmado = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                .contentType(MediaType.APPLICATION_JSON).content(corpo())).andReturn());
        mockMvc.perform(patch("/entregas/" + pixConfirmado + "/pagamento").header(HttpHeaders.AUTHORIZATION, bearerAdmin()))
                .andExpect(status().isOk());
        jdbcTemplate.update("update pedidos set status = 'PRONTO' where id in (?::uuid, ?::uuid, ?::uuid)", naoPago, pago, pixConfirmado);

        entregar(naoPago, false).andExpect(jsonPath("$.pagamento").value("EM_ABERTO"));
        entregar(pago, true).andExpect(jsonPath("$.pagamento").value("DINHEIRO"));
        entregar(pixConfirmado, false).andExpect(jsonPath("$.pagamento").value("PIX"));

        org.assertj.core.api.Assertions.assertThat(jdbcTemplate.queryForObject(
                "select c.valor_total from comandas c join pedidos p on p.comanda_id = c.id where p.id = ?::uuid",
                java.math.BigDecimal.class, naoPago)).isEqualByComparingTo("90.00");
    }

    private org.springframework.test.web.servlet.ResultActions entregar(String pedidoId, boolean pago) throws Exception {
        return mockMvc.perform(patch("/entrega/pedidos/" + pedidoId + "/entregue")
                        .header(HttpHeaders.AUTHORIZATION, bearerAdmin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"pago\":" + pago + "}"))
                .andExpect(status().isOk());
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder pedidoCom(String corpo, String troco) {
        return post("/entrega/pedidos").header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo.substring(0, corpo.length() - 1) + ",\"trocoPara\":" + troco + "}");
    }

    private String idDoPedido(MvcResult resultado) throws Exception {
        return com.jayway.jsonpath.JsonPath.read(resultado.getResponse().getContentAsString(), "$.id");
    }

    private String observacaoDaComanda(String pedidoId) {
        return jdbcTemplate.queryForObject("select c.observacao from comandas c join pedidos p on p.comanda_id = c.id "
                + "where p.id = ?::uuid", String.class, pedidoId);
    }

    @Test
    void perfilDeliveryCuidaDosPedidosMasNaoEntraNoRestoDaAdministracao() throws Exception {
        jdbcTemplate.update("insert into usuarios (id, nome, telefone, perfil, nome_completo) values (?, 'Cliente', ?, 'CLIENTE', 'Ana Souza')",
                clienteId, TELEFONE_CLIENTE);
        String pedidoId = idDoPedido(mockMvc.perform(post("/entrega/pedidos")
                .header(HttpHeaders.AUTHORIZATION, bearer(clienteId))
                .contentType(MediaType.APPLICATION_JSON).content(corpo())).andReturn());
        String delivery = "Bearer " + jwtService.gerarToken(
                new Usuario(UUID.randomUUID(), "delivery", null, Perfil.DELIVERY, null));

        mockMvc.perform(get("/entregas").header(HttpHeaders.AUTHORIZATION, delivery)).andExpect(status().isOk());
        mockMvc.perform(get("/entregas/pagamentos").header(HttpHeaders.AUTHORIZATION, delivery))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/entregas/" + pedidoId + "/pagamento").header(HttpHeaders.AUTHORIZATION, delivery))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/entregas/" + pedidoId + "/confirmacao-enviada")
                        .header(HttpHeaders.AUTHORIZATION, delivery))
                .andExpect(status().isNoContent());
        mockMvc.perform(patch("/entrega/pedidos/" + pedidoId + "/entregue")
                        .header(HttpHeaders.AUTHORIZATION, delivery))
                .andExpect(status().is(org.hamcrest.Matchers.not(403)));

        for (String rota : java.util.List.of("/caixa/atual", "/equipe", "/pedidos/historico", "/pedidos/fila", "/mesas")) {
            mockMvc.perform(get(rota).header(HttpHeaders.AUTHORIZATION, delivery)).andExpect(status().isForbidden());
        }
    }

    @Test
    void adminMudaOsTemposDeEntregaERetiradaQueOClienteVe() throws Exception {
        String novos = "{\"entregaMin\":60,\"retiradaMin\":20}";
        String delivery = "Bearer " + jwtService.gerarToken(
                new Usuario(UUID.randomUUID(), "delivery", null, Perfil.DELIVERY, null));

        mockMvc.perform(put("/tempos-delivery").header(HttpHeaders.AUTHORIZATION, delivery)
                        .contentType(MediaType.APPLICATION_JSON).content(novos))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/tempos-delivery").header(HttpHeaders.AUTHORIZATION, bearerAdmin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"entregaMin\":0,\"retiradaMin\":20}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/tempos-delivery")).andExpect(status().isOk())
                .andExpect(jsonPath("$.entregaMin").value(45)).andExpect(jsonPath("$.retiradaMin").value(30));

        mockMvc.perform(put("/tempos-delivery").header(HttpHeaders.AUTHORIZATION, bearerAdmin())
                        .contentType(MediaType.APPLICATION_JSON).content(novos))
                .andExpect(status().isOk());
        mockMvc.perform(get("/tempos-delivery"))
                .andExpect(jsonPath("$.entregaMin").value(60)).andExpect(jsonPath("$.retiradaMin").value(20));
        jdbcTemplate.update("update tempos_delivery set entrega_min = 45, retirada_min = 30");
    }

    private String bearerAdmin() {
        return "Bearer " + jwtService.gerarToken(new Usuario(UUID.randomUUID(), "admin", null, Perfil.ADMIN, null));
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
