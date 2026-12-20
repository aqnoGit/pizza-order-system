-- Data de cadastro do produto: o cardápio impresso marca "NOVO!" nos sabores recém-cadastrados.
-- Os produtos que já existem ficam sem data (não são novos), menos os dois que já saem como novos no impresso.
ALTER TABLE produtos ADD COLUMN criado_em TIMESTAMP WITH TIME ZONE;

UPDATE produtos SET criado_em = now()
WHERE nome IN ('Peito de Peru com Catupiry', 'Peito de Peru e Cream Cheese');
