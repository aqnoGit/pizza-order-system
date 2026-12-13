package com.pizzaria.entity;

public enum StatusPedido {
    AGUARDANDO_PAGAMENTO,
    REGISTRADO,
    EM_PREPARO,
    NO_FORNO,
    PRONTO,
    ENTREGUE,
    CANCELADO;

    public boolean permiteAvancarPara(StatusPedido novoStatus) {
        return this != AGUARDANDO_PAGAMENTO && novoStatus != CANCELADO && novoStatus.ordinal() == ordinal() + 1;
    }
}
