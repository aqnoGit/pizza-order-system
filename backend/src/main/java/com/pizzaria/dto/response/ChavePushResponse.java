package com.pizzaria.dto.response;

/** Chave pública VAPID; vazia quando o envio de avisos não está configurado no servidor. */
public record ChavePushResponse(String chavePublica) {
}
