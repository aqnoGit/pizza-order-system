-- Horário de funcionamento por dia da semana, mostrado no app do delivery quando a pizzaria está fechada.
-- Formato: "dia=HH:mm-HH:mm" separados por ";" (dia ISO: 1 = segunda ... 7 = domingo). Dia ausente = fechado.
ALTER TABLE funcionamento ADD COLUMN horarios VARCHAR(200) NOT NULL DEFAULT '';
