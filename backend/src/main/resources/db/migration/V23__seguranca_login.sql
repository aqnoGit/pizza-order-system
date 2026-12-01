ALTER TABLE usuarios ADD COLUMN tentativas_falhas INTEGER NOT NULL DEFAULT 0;
ALTER TABLE usuarios ADD COLUMN bloqueado_ate TIMESTAMP;

CREATE TABLE codigos_login (
    id UUID PRIMARY KEY,
    telefone VARCHAR(20) NOT NULL,
    nome VARCHAR(120),
    codigo_hash VARCHAR(100) NOT NULL,
    expira_em TIMESTAMP NOT NULL,
    tentativas INTEGER NOT NULL DEFAULT 0,
    usado BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em TIMESTAMP NOT NULL
);
CREATE INDEX ix_codigos_login_telefone ON codigos_login (telefone);
