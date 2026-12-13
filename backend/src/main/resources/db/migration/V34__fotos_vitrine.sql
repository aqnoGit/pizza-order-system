CREATE TABLE fotos_vitrine (
    id UUID PRIMARY KEY,
    local VARCHAR(20) NOT NULL,
    ordem INTEGER NOT NULL,
    tipo VARCHAR(30) NOT NULL,
    conteudo BYTEA NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT ck_fotos_vitrine_local CHECK (local IN ('CARROSSEL', 'ABERTURA'))
);

CREATE INDEX ix_fotos_vitrine_local_ordem ON fotos_vitrine (local, ordem);
