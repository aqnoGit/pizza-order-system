-- Item de promoção pode ser uma categoria inteira ("qualquer pizza salgada M", "qualquer calzone"):
-- o cliente escolhe o sabor na hora de pedir. Ou tem produto, ou tem categoria.
ALTER TABLE promocao_itens ALTER COLUMN produto_id DROP NOT NULL;
ALTER TABLE promocao_itens ADD COLUMN categoria VARCHAR(40);
ALTER TABLE promocao_itens ADD CONSTRAINT ck_promocao_itens_produto_ou_categoria
    CHECK ((produto_id IS NULL) <> (categoria IS NULL));
