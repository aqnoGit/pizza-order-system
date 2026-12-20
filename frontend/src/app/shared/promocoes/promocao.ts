/** Promoção como a API devolve (gestão e app do cliente). */
export interface ItemPromocao {
  /** Nulos quando o item é genérico (o cliente escolhe o sabor na categoria). */
  produtoId: string | null;
  nome: string | null;
  categoria: string | null;
  tamanho: 'MEDIA' | 'GRANDE' | null;
  quantidade: number;
  precoUnitario: number;
  generico: boolean;
}

export interface Promocao {
  id: string;
  nome: string;
  descricao: string | null;
  preco: number;
  precoNormal: number;
  ativa: boolean;
  disponivel: boolean;
  itens: ItemPromocao[];
}

const ROTULO_TAMANHO = { MEDIA: 'M', GRANDE: 'G' } as const;

/** "Pizza salgada M", "Calzone", "Bebida": nome de um item genérico, sem o sabor. */
export function nomeDaCategoria(categoria: string | null, tamanho: 'MEDIA' | 'GRANDE' | null): string {
  if (tamanho) {
    return `${categoria ?? 'Pizza'} ${ROTULO_TAMANHO[tamanho]}`;
  }
  if (/bebida/i.test(categoria ?? '')) {
    return 'Bebida';
  }
  return categoria ?? 'Item';
}

/** "Pizza Calabresa G", "Calzone Calpira", "Refrigerante 2L"; genérico: "Pizza salgada M à escolha". */
export function nomeDoItemDaPromocao(
  item: Pick<ItemPromocao, 'nome' | 'categoria' | 'tamanho'> & { generico?: boolean },
): string {
  if (item.generico || item.nome === null) {
    return `${nomeDaCategoria(item.categoria, item.tamanho)} à escolha`;
  }
  const categoria = (item.categoria ?? '').toLowerCase();
  if (item.tamanho) {
    return `Pizza ${item.nome} ${ROTULO_TAMANHO[item.tamanho]}`;
  }
  if (categoria.includes('calzone') && !/^calzone\b/i.test(item.nome.trim())) {
    return `Calzone ${item.nome}`;
  }
  return item.nome;
}

/** "1x Pizza Calabresa G + 2x Refrigerante 2L". */
export function resumoDaPromocao(promocao: Pick<Promocao, 'itens'>): string {
  return promocao.itens.map((item) => `${item.quantidade}x ${nomeDoItemDaPromocao(item)}`).join(' + ');
}

/** Pizza ou calzone na promoção: o delivery não aceita pedido só de bebidas. */
export function promocaoTemComida(promocao: Pick<Promocao, 'itens'>): boolean {
  return promocao.itens.some((item) => item.tamanho !== null || /pizza|calzone/i.test(item.categoria ?? ''));
}
