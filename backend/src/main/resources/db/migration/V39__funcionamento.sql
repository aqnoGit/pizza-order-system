-- Pizzaria aberta ou fechada para pedidos do delivery (separado do caixa, que fica aberto a semana toda).
CREATE TABLE funcionamento (
    id INTEGER PRIMARY KEY,
    aberta BOOLEAN NOT NULL,
    alterado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT ck_funcionamento_unico CHECK (id = 1)
);

INSERT INTO funcionamento (id, aberta) VALUES (1, TRUE);
