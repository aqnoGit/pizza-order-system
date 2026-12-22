-- Produtos que o cliente pode trocar por pontos (o valor em pontos sai do preço).
ALTER TABLE produtos ADD COLUMN cardapio_de_pontos BOOLEAN NOT NULL DEFAULT FALSE;

-- Começa com bebidas, calzones, bordas recheadas e as pizzas salgadas mais baratas.
UPDATE produtos SET cardapio_de_pontos = TRUE WHERE categoria IN ('Bebidas', 'Calzone', 'Bordas Recheadas');
UPDATE produtos SET cardapio_de_pontos = TRUE
 WHERE categoria = 'Pizza salgada'
   AND preco_media = (SELECT MIN(preco_media) FROM produtos WHERE categoria = 'Pizza salgada');

-- Borda trocada por pontos numa pizza paga em dinheiro.
ALTER TABLE itens_pedido ADD COLUMN pontos_borda INTEGER;
ALTER TABLE itens_pedido ADD CONSTRAINT ck_itens_pedido_pontos_borda CHECK (pontos_borda IS NULL OR pontos_borda > 0);
