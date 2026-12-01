export type StatusPedidoCozinha = 'REGISTRADO' | 'EM_PREPARO' | 'NO_FORNO' | 'PRONTO';

/** PIZZA tem sabores e tamanho; OUTRO são bebidas e demais produtos. */
export type TipoItemCozinha = 'PIZZA' | 'OUTRO';

export interface ItemPedidoCozinha {
  tipo: TipoItemCozinha;
  tamanho: 'M' | 'G' | null;
  sabores: string[];
  quantidade: number;
  observacao: string | null;
  /** Calzone é um item OUTRO, mas o rótulo mostra o nome "Calzone". */
  calzone?: boolean;
  /** Nome da borda recheada da pizza, quando houver. */
  borda?: string | null;
}

export interface PedidoCozinha {
  id: string;
  numeroMesa: number;
  status: StatusPedidoCozinha;
  registradoEm: number;
  iniciadoEm: number | null;
  observacao: string | null;
  /** Pedido extra de uma comanda que já está aberta na cozinha: vai para o topo da fila. */
  prioritario: boolean;
  retirada: boolean;
  itens: ItemPedidoCozinha[];
}
