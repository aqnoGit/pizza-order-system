-- Programa de pontos do delivery: cada ganho, resgate e estorno da conta do cliente, ligado ao pedido.
CREATE TABLE pontos_movimentos (
    id UUID PRIMARY KEY,
    cliente_id UUID NOT NULL REFERENCES usuarios (id),
    pedido_id UUID NOT NULL REFERENCES pedidos (id),
    tipo VARCHAR(20) NOT NULL,
    pontos INTEGER NOT NULL,
    criado_em TIMESTAMP NOT NULL,
    CONSTRAINT ck_pontos_movimentos_tipo CHECK (tipo IN ('GANHO', 'RESGATE', 'ESTORNO')),
    CONSTRAINT ck_pontos_movimentos_pontos CHECK (pontos > 0),
    CONSTRAINT uk_pontos_movimentos_pedido_tipo UNIQUE (pedido_id, tipo)
);

CREATE INDEX idx_pontos_movimentos_cliente ON pontos_movimentos (cliente_id);

-- Item trocado por pontos: guarda quantos pontos custou (o preço dele fica zero).
ALTER TABLE itens_pedido ADD COLUMN pontos INTEGER;
ALTER TABLE itens_pedido ADD CONSTRAINT ck_itens_pedido_pontos CHECK (pontos IS NULL OR pontos > 0);
