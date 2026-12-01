ALTER TABLE comandas ALTER COLUMN mesa_id DROP NOT NULL;
ALTER TABLE comandas ALTER COLUMN garcom_id DROP NOT NULL;
ALTER TABLE comandas ADD COLUMN cliente_id UUID REFERENCES usuarios (id);
ALTER TABLE comandas ADD COLUMN endereco VARCHAR(500);
ALTER TABLE comandas ADD COLUMN taxa_entrega NUMERIC(10, 2) NOT NULL DEFAULT 0;
ALTER TABLE comandas ADD CONSTRAINT ck_comandas_entrega
    CHECK (cliente_id IS NULL OR (mesa_id IS NULL AND garcom_id IS NULL));
