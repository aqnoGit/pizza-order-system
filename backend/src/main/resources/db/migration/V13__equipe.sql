ALTER TABLE usuarios ADD COLUMN ativo BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE usuarios ADD COLUMN nome_completo VARCHAR(120);
UPDATE usuarios SET nome_completo = nome;
ALTER TABLE usuarios ALTER COLUMN nome_completo SET NOT NULL;
ALTER TABLE usuarios ALTER COLUMN telefone DROP NOT NULL;
