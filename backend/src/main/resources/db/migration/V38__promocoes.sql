-- Promoções do delivery: um conjunto de itens (combo ou um item só) por um preço fechado.
CREATE TABLE promocoes (
    id UUID PRIMARY KEY,
    nome VARCHAR(80) NOT NULL,
    descricao VARCHAR(255),
    preco NUMERIC(10, 2) NOT NULL,
    ativa BOOLEAN NOT NULL DEFAULT FALSE,
    criada_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT ck_promocoes_preco CHECK (preco > 0)
);

CREATE TABLE promocao_itens (
    promocao_id UUID NOT NULL,
    posicao INTEGER NOT NULL,
    produto_id UUID NOT NULL,
    tamanho VARCHAR(10),
    quantidade INTEGER NOT NULL,
    PRIMARY KEY (promocao_id, posicao),
    CONSTRAINT fk_promocao_itens_promocao FOREIGN KEY (promocao_id) REFERENCES promocoes (id) ON DELETE CASCADE,
    CONSTRAINT fk_promocao_itens_produto FOREIGN KEY (produto_id) REFERENCES produtos (id),
    CONSTRAINT ck_promocao_itens_quantidade CHECK (quantidade > 0)
);

-- Itens de pedido vindos de uma promoção guardam qual foi e o nome dela na hora do pedido.
ALTER TABLE itens_pedido ADD COLUMN promocao_id UUID;
ALTER TABLE itens_pedido ADD COLUMN promocao_nome VARCHAR(80);
