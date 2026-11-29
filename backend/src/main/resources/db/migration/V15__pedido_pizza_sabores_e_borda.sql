UPDATE produtos SET categoria = 'Pizza salgada' WHERE categoria = 'Pizzas';
UPDATE produtos SET categoria = 'Calzone' WHERE categoria = 'Calzones';

ALTER TABLE itens_pedido ADD COLUMN borda_id UUID NULL;
ALTER TABLE itens_pedido ADD CONSTRAINT fk_itens_pedido_borda FOREIGN KEY (borda_id) REFERENCES produtos (id);

CREATE TABLE item_pedido_sabores (
    item_pedido_id UUID NOT NULL,
    posicao INTEGER NOT NULL,
    produto_id UUID NOT NULL,
    CONSTRAINT pk_item_pedido_sabores PRIMARY KEY (item_pedido_id, posicao),
    CONSTRAINT fk_item_pedido_sabores_item FOREIGN KEY (item_pedido_id) REFERENCES itens_pedido (id) ON DELETE CASCADE,
    CONSTRAINT fk_item_pedido_sabores_produto FOREIGN KEY (produto_id) REFERENCES produtos (id),
    CONSTRAINT ck_item_pedido_sabores_posicao CHECK (posicao >= 0 AND posicao < 2)
);
