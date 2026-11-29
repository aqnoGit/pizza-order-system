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
