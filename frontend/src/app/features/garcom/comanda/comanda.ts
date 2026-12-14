export type StatusComanda = 'ABERTA' | 'FECHADA';

export interface Comanda {
  id: string;
  mesaId: string;
  garcomId: string;
  status: StatusComanda;
  abertaEm: string;
  fechadaEm: string | null;
  valorTotal: number;
  observacao: string | null;
}

export interface ItemComanda {
  nome: string;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
  /** Status do pedido do item (REGISTRADO, EM_PREPARO, NO_FORNO, PRONTO, ENTREGUE...). */
  status?: string | null;
  /** Categoria do produto (na pizza, a do primeiro sabor): "Pizza salgada", "Calzone"... */
  categoria?: string | null;
  tamanho?: 'MEDIA' | 'GRANDE' | null;
}

export interface ComandaDetalhes {
  id: string;
  mesaId: string;
  garcomId: string;
  status: StatusComanda;
  abertaEm: string;
  fechadaEm: string | null;
  valorTotal: number;
  itens: ItemComanda[];
}
