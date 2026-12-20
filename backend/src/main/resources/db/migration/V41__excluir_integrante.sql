-- Membro da equipe excluído pela gestão: some da lista e não entra mais no sistema,
-- mas continua no banco porque comandas, pedidos e caixas antigos apontam para ele.
ALTER TABLE usuarios ADD COLUMN excluido_em TIMESTAMP WITH TIME ZONE;
