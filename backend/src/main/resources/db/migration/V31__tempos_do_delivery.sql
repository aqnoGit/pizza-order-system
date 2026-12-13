CREATE TABLE tempos_delivery (
    id INTEGER PRIMARY KEY,
    entrega_min INTEGER NOT NULL,
    retirada_min INTEGER NOT NULL,
    CONSTRAINT ck_tempos_delivery_unico CHECK (id = 1),
    CONSTRAINT ck_tempos_delivery_positivos CHECK (entrega_min > 0 AND retirada_min > 0)
);

INSERT INTO tempos_delivery (id, entrega_min, retirada_min) VALUES (1, 45, 30);
