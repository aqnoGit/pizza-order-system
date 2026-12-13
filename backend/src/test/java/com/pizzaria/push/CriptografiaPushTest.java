package com.pizzaria.push;

import static org.assertj.core.api.Assertions.assertThat;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.SecureRandom;
import java.security.interfaces.ECPublicKey;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;

class CriptografiaPushTest {

    @Test
    void oNavegadorConsegueDecifrarAMensagem() throws Exception {
        KeyPairGenerator gerador = KeyPairGenerator.getInstance("EC");
        gerador.initialize(CriptografiaPush.curva());
        KeyPair navegador = gerador.generateKeyPair();
        byte[] chaveNavegador = CriptografiaPush.pontoBruto((ECPublicKey) navegador.getPublic());
        byte[] segredo = new byte[16];
        new SecureRandom().nextBytes(segredo);
        byte[] mensagem = "{\"titulo\":\"Pedido pronto - Mesa 05\"}".getBytes(StandardCharsets.UTF_8);

        byte[] corpo = CriptografiaPush.cifrar(mensagem, CriptografiaPush.codificar(chaveNavegador),
                CriptografiaPush.codificar(segredo));

        // Decifra como o navegador faz (RFC 8291).
        ByteBuffer leitura = ByteBuffer.wrap(corpo);
        byte[] sal = new byte[16];
        leitura.get(sal);
        assertThat(leitura.getInt()).isEqualTo(4096);
        byte[] chaveServidor = new byte[leitura.get()];
        leitura.get(chaveServidor);
        byte[] cifrado = new byte[leitura.remaining()];
        leitura.get(cifrado);

        KeyAgreement acordo = KeyAgreement.getInstance("ECDH");
        acordo.init(navegador.getPrivate());
        acordo.doPhase(CriptografiaPush.chavePublica(chaveServidor), true);
        byte[] prkChave = CriptografiaPush.hmac(segredo, acordo.generateSecret());
        byte[] ikm = CriptografiaPush.hmac(prkChave, CriptografiaPush.juntar(
                "WebPush: info\0".getBytes(StandardCharsets.US_ASCII), chaveNavegador, chaveServidor, new byte[] {1}));
        byte[] prk = CriptografiaPush.hmac(sal, ikm);
        byte[] cek = Arrays.copyOf(CriptografiaPush.hmac(prk, "Content-Encoding: aes128gcm\0\1".getBytes(StandardCharsets.US_ASCII)), 16);
        byte[] nonce = Arrays.copyOf(CriptografiaPush.hmac(prk, "Content-Encoding: nonce\0\1".getBytes(StandardCharsets.US_ASCII)), 12);
        Cipher cifra = Cipher.getInstance("AES/GCM/NoPadding");
        cifra.init(Cipher.DECRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(128, nonce));
        byte[] aberto = cifra.doFinal(cifrado);

        assertThat(aberto[aberto.length - 1]).isEqualTo((byte) 2);
        assertThat(Arrays.copyOf(aberto, aberto.length - 1)).isEqualTo(mensagem);
    }

    @Test
    void cabecalhoVapidAssinadoComAChavePrivada() throws Exception {
        String[] chaves = CriptografiaPush.gerarChavesVapid();

        String cabecalho = CriptografiaPush.cabecalhoVapid("https://fcm.googleapis.com/fcm/send/abc",
                "https://pizza-order-system.pages.dev", chaves[0], chaves[1]);

        assertThat(cabecalho).startsWith("vapid t=").endsWith(", k=" + chaves[0]);
        String token = cabecalho.substring("vapid t=".length(), cabecalho.indexOf(','));
        Claims claims = Jwts.parser()
                .verifyWith(CriptografiaPush.chavePublica(CriptografiaPush.decodificar(chaves[0])))
                .build().parseSignedClaims(token).getPayload();
        assertThat(claims.getAudience()).containsExactly("https://fcm.googleapis.com");
        String carga = new String(java.util.Base64.getUrlDecoder().decode(token.split("\\.")[1]), StandardCharsets.UTF_8);
        assertThat(carga).contains("\"aud\":\"https://fcm.googleapis.com\"");
        assertThat(claims.getSubject()).isEqualTo("https://pizza-order-system.pages.dev");
        assertThat(CriptografiaPush.decodificar(chaves[0])).hasSize(65);
    }
}
