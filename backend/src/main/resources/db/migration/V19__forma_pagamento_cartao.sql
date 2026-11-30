UPDATE comandas SET forma_pagamento = 'CARTAO' WHERE forma_pagamento IN ('CREDITO', 'DEBITO');

ALTER TABLE comandas DROP CONSTRAINT ck_comandas_forma_pagamento;
ALTER TABLE comandas ADD CONSTRAINT ck_comandas_forma_pagamento
    CHECK (forma_pagamento IN ('PIX', 'CARTAO', 'DINHEIRO'));
