-- Entrada lançada à mão no caixa (ex.: pedido feito direto no balcão, fora do sistema).
CREATE TABLE entradas_caixa (
    id UUID PRIMARY KEY,
    caixa_id UUID NOT NULL REFERENCES caixas (id),
    valor NUMERIC(10, 2) NOT NULL,
    forma_pagamento VARCHAR(20) NOT NULL,
    descricao VARCHAR(200) NOT NULL,
    registrada_em TIMESTAMP NOT NULL,
    CONSTRAINT ck_entradas_caixa_valor CHECK (valor > 0),
    CONSTRAINT ck_entradas_caixa_forma CHECK (forma_pagamento IN ('PIX', 'CARTAO', 'DINHEIRO'))
);

CREATE INDEX idx_entradas_caixa_caixa ON entradas_caixa (caixa_id);
