package com.pizzaria.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pizzaria.dto.request.PushInscricaoRequest;
import com.pizzaria.dto.response.ChavePushResponse;
import com.pizzaria.entity.PushInscricao;
import com.pizzaria.push.CriptografiaPush;
import com.pizzaria.repository.PushInscricaoRepository;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Avisos Web Push: chegam ao celular mesmo com a tela bloqueada ou o navegador em segundo plano.
 * Sem as chaves VAPID configuradas, o envio fica desligado e nada quebra.
 */
@Slf4j
@Service
public class PushService {

    private static final int SEGUNDOS_VALIDADE = 10 * 60;

    private final PushInscricaoRepository repositorio;
    private final ObjectMapper json;
    private final String chavePublica;
    private final String chavePrivada;
    private final String assunto;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ExecutorService envios = Executors.newSingleThreadExecutor(tarefa -> {
        Thread thread = new Thread(tarefa, "envio-push");
        thread.setDaemon(true);
        return thread;
    });

    public PushService(PushInscricaoRepository repositorio, ObjectMapper json,
            @Value("${push.chave-publica:}") String chavePublica,
            @Value("${push.chave-privada:}") String chavePrivada,
            @Value("${push.assunto:https://pizza-order-system.pages.dev}") String assunto) {
        this.repositorio = repositorio;
        this.json = json;
        this.chavePublica = chavePublica.trim();
        this.chavePrivada = chavePrivada.trim();
        this.assunto = assunto.trim();
        if (!ativo()) {
            log.warn("Avisos push desligados: defina PUSH_CHAVE_PUBLICA e PUSH_CHAVE_PRIVADA.");
        }
    }

    public boolean ativo() {
        return !chavePublica.isEmpty() && !chavePrivada.isEmpty();
    }

    public ChavePushResponse chavePublica() {
        return new ChavePushResponse(ativo() ? chavePublica : "");
    }

    @Transactional
    public void inscrever(UUID usuarioId, PushInscricaoRequest requisicao) {
        repositorio.findByEndpoint(requisicao.endpoint()).ifPresentOrElse(
                inscricao -> inscricao.atualizar(usuarioId, requisicao.p256dh(), requisicao.auth()),
                () -> repositorio.save(new PushInscricao(usuarioId, requisicao.endpoint(), requisicao.p256dh(),
                        requisicao.auth())));
    }

    @Transactional
    public void cancelar(String endpoint) {
        repositorio.deleteByEndpoint(endpoint);
    }

    /** Envia para todos os celulares inscritos depois que a transação atual for gravada. */
    public void avisarTodos(String titulo, String corpo, String url, String etiqueta) {
        if (!ativo()) {
            return;
        }
        Runnable envio = () -> envios.submit(() -> enviarParaTodos(titulo, corpo, url, etiqueta));
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    envio.run();
                }
            });
        } else {
            envio.run();
        }
    }

    private void enviarParaTodos(String titulo, String corpo, String url, String etiqueta) {
        try {
            Map<String, String> aviso = new LinkedHashMap<>();
            aviso.put("titulo", titulo);
            aviso.put("corpo", corpo);
            aviso.put("url", url);
            aviso.put("etiqueta", etiqueta);
            byte[] mensagem = json.writeValueAsBytes(aviso);
            List<PushInscricao> inscricoes = repositorio.findAll();
            for (PushInscricao inscricao : inscricoes) {
                enviar(inscricao, mensagem);
            }
        } catch (Exception erro) {
            log.warn("Falha ao montar o aviso push: {}", erro.getMessage());
        }
    }

    private void enviar(PushInscricao inscricao, byte[] mensagem) {
        try {
            byte[] corpo = CriptografiaPush.cifrar(mensagem, inscricao.getP256dh(), inscricao.getAuth());
            HttpRequest requisicao = HttpRequest.newBuilder(URI.create(inscricao.getEndpoint()))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization",
                            CriptografiaPush.cabecalhoVapid(inscricao.getEndpoint(), assunto, chavePublica, chavePrivada))
                    .header("Content-Encoding", "aes128gcm")
                    .header("Content-Type", "application/octet-stream")
                    .header("TTL", String.valueOf(SEGUNDOS_VALIDADE))
                    .header("Urgency", "high")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(corpo))
                    .build();
            int status = http.send(requisicao, HttpResponse.BodyHandlers.discarding()).statusCode();
            if (status == 404 || status == 410) {
                repositorio.deleteByEndpoint(inscricao.getEndpoint());
            } else if (status >= 300) {
                log.warn("Aviso push recusado ({}) por {}", status, URI.create(inscricao.getEndpoint()).getHost());
            }
        } catch (InterruptedException erro) {
            Thread.currentThread().interrupt();
        } catch (Exception erro) {
            log.warn("Falha ao enviar aviso push: {}", erro.getMessage());
        }
    }
}
