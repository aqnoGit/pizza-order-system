ALTER TABLE pedidos DROP CONSTRAINT ck_pedidos_status;
ALTER TABLE pedidos ADD CONSTRAINT ck_pedidos_status
    CHECK (status IN ('AGUARDANDO_PAGAMENTO', 'REGISTRADO', 'EM_PREPARO', 'NO_FORNO', 'PRONTO', 'ENTREGUE'));
ALTER TABLE pedidos ADD COLUMN pagamento_confirmado_em TIMESTAMP;
ALTER TABLE pedidos ADD COLUMN confirmacao_enviada_em TIMESTAMP;
