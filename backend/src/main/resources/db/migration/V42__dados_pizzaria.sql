-- Dados da pizzaria e taxa de entrega, editáveis em Configurações (antes ficavam fixos no código).
CREATE TABLE dados_pizzaria (
    id INTEGER PRIMARY KEY,
    nome VARCHAR(80) NOT NULL,
    endereco VARCHAR(200) NOT NULL,
    whatsapp VARCHAR(13) NOT NULL,
    taxa_entrega NUMERIC(10, 2) NOT NULL,
    CONSTRAINT ck_dados_pizzaria_unico CHECK (id = 1),
    CONSTRAINT ck_dados_pizzaria_taxa CHECK (taxa_entrega >= 0)
);

INSERT INTO dados_pizzaria (id, nome, endereco, whatsapp, taxa_entrega)
VALUES (1, 'Pede Pizza', 'R. Professora Cliencina Rios, 229 - Centro, Várzea do Poço - BA', '5574999271239', 5.00);
