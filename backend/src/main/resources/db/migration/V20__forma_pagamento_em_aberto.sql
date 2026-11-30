ALTER TABLE comandas DROP CONSTRAINT ck_comandas_forma_pagamento;
ALTER TABLE comandas ADD CONSTRAINT ck_comandas_forma_pagamento
    CHECK (forma_pagamento IN ('PIX', 'CARTAO', 'DINHEIRO', 'EM_ABERTO'));
