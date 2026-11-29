ALTER TABLE produtos ALTER COLUMN preco DROP NOT NULL;
ALTER TABLE produtos ADD COLUMN preco_media NUMERIC(10, 2) NULL;
ALTER TABLE produtos ADD COLUMN preco_grande NUMERIC(10, 2) NULL;
ALTER TABLE produtos ADD CONSTRAINT ck_produtos_preco_media CHECK (preco_media IS NULL OR preco_media >= 0);
ALTER TABLE produtos ADD CONSTRAINT ck_produtos_preco_grande CHECK (preco_grande IS NULL OR preco_grande >= 0);
ALTER TABLE itens_pedido ADD COLUMN tamanho VARCHAR(10) NULL;
ALTER TABLE itens_pedido ADD CONSTRAINT ck_itens_pedido_tamanho CHECK (tamanho IN ('MEDIA', 'GRANDE'));
