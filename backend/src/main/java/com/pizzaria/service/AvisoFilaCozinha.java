package com.pizzaria.service;

import com.pizzaria.dto.response.StatusEntregaResponse;
import com.pizzaria.entity.Pedido;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Avisa as telas da cozinha que um pedido mudou de status (puxado, no forno, pronto, entregue ou
 * cancelado), para elas se atualizarem só quando há novidade, sem ficar consultando o servidor.
 * O aviso sai depois de a mudança ser gravada, para a tela não ler o status antigo.
 */
@Component
@RequiredArgsConstructor
public class AvisoFilaCozinha {

    public static final String TOPICO_STATUS_FILA = "/topic/pedidos/fila/status";

    private final SimpMessagingTemplate mensageria;

    public void statusMudou(Pedido pedido) {
        StatusEntregaResponse aviso = new StatusEntregaResponse(pedido.getId(), pedido.getStatus());
        Runnable enviar = () -> mensageria.convertAndSend(TOPICO_STATUS_FILA, aviso);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    enviar.run();
                }
            });
        } else {
            enviar.run();
        }
    }
}
