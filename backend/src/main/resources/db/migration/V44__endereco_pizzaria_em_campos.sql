-- Endereço da pizzaria em campos separados (rua, número, bairro, cidade, estado).
ALTER TABLE dados_pizzaria ADD COLUMN rua VARCHAR(120) NOT NULL DEFAULT '';
ALTER TABLE dados_pizzaria ADD COLUMN numero VARCHAR(10) NOT NULL DEFAULT '';
ALTER TABLE dados_pizzaria ADD COLUMN bairro VARCHAR(60) NOT NULL DEFAULT '';
ALTER TABLE dados_pizzaria ADD COLUMN cidade VARCHAR(60) NOT NULL DEFAULT '';
ALTER TABLE dados_pizzaria ADD COLUMN estado VARCHAR(2) NOT NULL DEFAULT '';

UPDATE dados_pizzaria
SET rua = 'R. Professora Cliencina Rios', numero = '229', bairro = 'Centro', cidade = 'Várzea do Poço', estado = 'BA'
WHERE id = 1;

ALTER TABLE dados_pizzaria DROP COLUMN endereco;
