export type TamanhoPizza = 'MEDIA' | 'GRANDE';

export interface Produto {
  id: string;
  nome: string;
  descricao: string | null;
  preco: number | null;
  precoMedia: number | null;
  precoGrande: number | null;
  categoria: string;
}

export interface ItemPedidoRequest {
  produtoId: string;
  quantidade: number;
  tamanho: TamanhoPizza | null;
  sabores: string[] | null;
  observacao: string | null;
  bordaId: string | null;
}
