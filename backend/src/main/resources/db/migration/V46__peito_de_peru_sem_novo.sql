-- "NOVO!" só vale para sabor cadastrado pelo sistema: os dois Peito de Peru deixam de sair como novos.
UPDATE produtos SET criado_em = NULL
WHERE nome IN ('Peito de Peru com Catupiry', 'Peito de Peru e Cream Cheese');
