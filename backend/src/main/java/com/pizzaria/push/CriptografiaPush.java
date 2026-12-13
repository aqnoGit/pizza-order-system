package com.pizzaria.push;

import io.jsonwebtoken.Jwts;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.SecureRandom;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPrivateKeySpec;
import java.security.spec.ECPublicKeySpec;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.Date;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Web Push sem bibliotecas externas: cifra a mensagem como manda a RFC 8291 (aes128gcm)
 * e assina o cabeçalho VAPID (RFC 8292) com ES256.
 */
public final class CriptografiaPush {

    private static final int TAMANHO_REGISTRO = 4096;
    private static final SecureRandom ALEATORIO = new SecureRandom();
    private static final ECParameterSpec CURVA = curvaP256();

    private CriptografiaPush() {
    }

    /** Corpo cifrado pronto para o POST ao endpoint do navegador. */
    public static byte[] cifrar(byte[] mensagem, String p256dhBase64, String authBase64) throws GeneralSecurityException {
        byte[] chaveDoNavegador = decodificar(p256dhBase64);
        byte[] segredoDoNavegador = decodificar(authBase64);

        KeyPairGenerator gerador = KeyPairGenerator.getInstance("EC");
        gerador.initialize(CURVA);
        KeyPair efemera = gerador.generateKeyPair();
        byte[] chaveEfemera = pontoBruto((ECPublicKey) efemera.getPublic());

        KeyAgreement acordo = KeyAgreement.getInstance("ECDH");
        acordo.init(efemera.getPrivate());
        acordo.doPhase(chavePublica(chaveDoNavegador), true);
        byte[] segredoEcdh = acordo.generateSecret();

        byte[] prkChave = hmac(segredoDoNavegador, segredoEcdh);
        byte[] infoChave = juntar("WebPush: info\0".getBytes(StandardCharsets.US_ASCII), chaveDoNavegador, chaveEfemera,
                new byte[] {1});
        byte[] ikm = hmac(prkChave, infoChave);

        byte[] sal = new byte[16];
        ALEATORIO.nextBytes(sal);
        byte[] prk = hmac(sal, ikm);
        byte[] cek = Arrays.copyOf(hmac(prk, "Content-Encoding: aes128gcm\0\1".getBytes(StandardCharsets.US_ASCII)), 16);
        byte[] nonce = Arrays.copyOf(hmac(prk, "Content-Encoding: nonce\0\1".getBytes(StandardCharsets.US_ASCII)), 12);

        Cipher cifra = Cipher.getInstance("AES/GCM/NoPadding");
        cifra.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(128, nonce));
        byte[] cifrado = cifra.doFinal(juntar(mensagem, new byte[] {2}));

        ByteBuffer corpo = ByteBuffer.allocate(16 + 4 + 1 + chaveEfemera.length + cifrado.length);
        corpo.put(sal).putInt(TAMANHO_REGISTRO).put((byte) chaveEfemera.length).put(chaveEfemera).put(cifrado);
        return corpo.array();
    }

    /** Valor do cabeçalho Authorization: "vapid t=..., k=...". */
    public static String cabecalhoVapid(String endpoint, String assunto, String chavePublica, String chavePrivada)
            throws GeneralSecurityException {
        java.net.URI uri = java.net.URI.create(endpoint);
        String origem = uri.getScheme() + "://" + uri.getAuthority();
        String token = Jwts.builder()
                .header().add("typ", "JWT").and()
                .claim("aud", origem)
                .subject(assunto)
                .expiration(Date.from(Instant.now().plusSeconds(12 * 60 * 60)))
                .signWith(chavePrivada(decodificar(chavePrivada)), Jwts.SIG.ES256)
                .compact();
        return "vapid t=" + token + ", k=" + chavePublica;
    }

    /** Par novo de chaves VAPID: [pública, privada] em Base64 URL. */
    public static String[] gerarChavesVapid() throws GeneralSecurityException {
        KeyPairGenerator gerador = KeyPairGenerator.getInstance("EC");
        gerador.initialize(CURVA);
        KeyPair par = gerador.generateKeyPair();
        byte[] privada = paraBytes(((ECPrivateKey) par.getPrivate()).getS());
        return new String[] {codificar(pontoBruto((ECPublicKey) par.getPublic())), codificar(privada)};
    }

    static ECPublicKey chavePublica(byte[] ponto) throws GeneralSecurityException {
        if (ponto.length != 65 || ponto[0] != 4) {
            throw new GeneralSecurityException("Chave pública inválida");
        }
        BigInteger x = new BigInteger(1, Arrays.copyOfRange(ponto, 1, 33));
        BigInteger y = new BigInteger(1, Arrays.copyOfRange(ponto, 33, 65));
        return (ECPublicKey) KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(new ECPoint(x, y), CURVA));
    }

    static ECPrivateKey chavePrivada(byte[] d) throws GeneralSecurityException {
        return (ECPrivateKey) KeyFactory.getInstance("EC").generatePrivate(new ECPrivateKeySpec(new BigInteger(1, d), CURVA));
    }

    static byte[] pontoBruto(ECPublicKey chave) {
        return juntar(new byte[] {4}, paraBytes(chave.getW().getAffineX()), paraBytes(chave.getW().getAffineY()));
    }

    static ECParameterSpec curva() {
        return CURVA;
    }

    static byte[] hmac(byte[] chave, byte[] dados) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(chave, "HmacSHA256"));
        return mac.doFinal(dados);
    }

    static byte[] decodificar(String base64) {
        String limpo = base64.trim().replace('+', '-').replace('/', '_').replace("=", "");
        return Base64.getUrlDecoder().decode(limpo);
    }

    static String codificar(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static byte[] paraBytes(BigInteger valor) {
        byte[] bruto = valor.toByteArray();
        byte[] resultado = new byte[32];
        int copiar = Math.min(bruto.length, 32);
        System.arraycopy(bruto, bruto.length - copiar, resultado, 32 - copiar, copiar);
        return resultado;
    }

    static byte[] juntar(byte[]... partes) {
        int total = 0;
        for (byte[] parte : partes) {
            total += parte.length;
        }
        ByteBuffer buffer = ByteBuffer.allocate(total);
        for (byte[] parte : partes) {
            buffer.put(parte);
        }
        return buffer.array();
    }

    private static ECParameterSpec curvaP256() {
        try {
            AlgorithmParameters parametros = AlgorithmParameters.getInstance("EC");
            parametros.init(new ECGenParameterSpec("secp256r1"));
            return parametros.getParameterSpec(ECParameterSpec.class);
        } catch (GeneralSecurityException erro) {
            throw new IllegalStateException(erro);
        }
    }
}
