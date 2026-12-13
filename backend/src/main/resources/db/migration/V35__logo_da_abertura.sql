-- Tamanho (% da largura da tela) e altura (% do topo) da logo sobre a foto de abertura.
ALTER TABLE fotos_vitrine ADD COLUMN logo_largura INTEGER;
ALTER TABLE fotos_vitrine ADD COLUMN logo_topo INTEGER;
ALTER TABLE fotos_vitrine ADD CONSTRAINT ck_fotos_vitrine_logo
    CHECK ((logo_largura IS NULL OR logo_largura BETWEEN 10 AND 80) AND (logo_topo IS NULL OR logo_topo BETWEEN 0 AND 90));
