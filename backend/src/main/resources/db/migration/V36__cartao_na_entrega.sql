-- Pedido de delivery pago com cartão na maquininha, na entrega ou na retirada (em vez do link de pagamento).
ALTER TABLE comandas ADD COLUMN cartao_na_entrega BOOLEAN NOT NULL DEFAULT FALSE;
