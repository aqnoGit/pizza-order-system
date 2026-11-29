CREATE TABLE caixas (
    id UUID PRIMARY KEY,
    responsavel_id UUID NOT NULL,
    status VARCHAR(20) NOT NULL,
    aberto_em TIMESTAMP NOT NULL,
    fechado_em TIMESTAMP,
    fundo_abertura NUMERIC(10, 2) NOT NULL DEFAULT 0,
    valor_contado NUMERIC(10, 2),
    observacao VARCHAR(500),
    CONSTRAINT fk_caixas_responsavel FOREIGN KEY (responsavel_id) REFERENCES usuarios (id),
    CONSTRAINT ck_caixas_status CHECK (status IN ('ABERTO', 'FECHADO'))
);

CREATE UNIQUE INDEX ux_caixas_aberto ON caixas (status) WHERE status = 'ABERTO';

CREATE TABLE saidas_caixa (
    id UUID PRIMARY KEY,
    caixa_id UUID NOT NULL,
    valor NUMERIC(10, 2) NOT NULL,
    motivo VARCHAR(200) NOT NULL,
    registrada_em TIMESTAMP NOT NULL,
    CONSTRAINT fk_saidas_caixa_caixa FOREIGN KEY (caixa_id) REFERENCES caixas (id)
);

ALTER TABLE comandas ADD COLUMN forma_pagamento VARCHAR(20) NULL;
ALTER TABLE comandas ADD CONSTRAINT ck_comandas_forma_pagamento
    CHECK (forma_pagamento IN ('PIX', 'CREDITO', 'DEBITO', 'DINHEIRO'));
ALTER TABLE comandas ADD COLUMN caixa_id UUID NULL;
ALTER TABLE comandas ADD CONSTRAINT fk_comandas_caixa FOREIGN KEY (caixa_id) REFERENCES caixas (id);
