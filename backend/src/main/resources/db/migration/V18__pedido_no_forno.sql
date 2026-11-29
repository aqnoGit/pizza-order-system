ALTER TABLE pedidos DROP CONSTRAINT ck_pedidos_status;
ALTER TABLE pedidos ADD CONSTRAINT ck_pedidos_status
    CHECK (status IN ('REGISTRADO', 'EM_PREPARO', 'NO_FORNO', 'PRONTO', 'ENTREGUE'));
