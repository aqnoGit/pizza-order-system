package com.pizzaria.exception;

public class ContaBloqueadaException extends RuntimeException {

    public static final String MENSAGEM = "Conta bloqueada apos 3 tentativas erradas. Peca ao administrador para desbloquear.";

    public ContaBloqueadaException() {
        super(MENSAGEM);
    }
}
