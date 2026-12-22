export type FormaPagamentoEntrega = 'PIX' | 'CARTAO' | 'DINHEIRO' | 'EM_ABERTO';

export const ROTULO_PAGAMENTO: Record<FormaPagamentoEntrega, string> = {
  PIX: 'Pix',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
  EM_ABERTO: 'Em aberto',
};

export type TamanhoEntrega = 'MEDIA' | 'GRANDE';

export type StatusEntrega = 'AGUARDANDO_PAGAMENTO' | 'RECEBIDO' | 'EM_PREPARO' | 'NO_FORNO' | 'SAIU_PARA_ENTREGA' | 'ENTREGUE' | 'CANCELADO';

export const ETAPAS_STATUS: { status: StatusEntrega; rotulo: string }[] = [
  { status: 'RECEBIDO', rotulo: 'Pedido recebido' },
  { status: 'EM_PREPARO', rotulo: 'Em preparo' },
  { status: 'SAIU_PARA_ENTREGA', rotulo: 'Saiu para entrega' },
  { status: 'ENTREGUE', rotulo: 'Finalizado' },
];

export const ETAPAS_RETIRADA: { status: StatusEntrega; rotulo: string }[] = [
  { status: 'RECEBIDO', rotulo: 'Pedido recebido' },
  { status: 'EM_PREPARO', rotulo: 'Em preparo' },
  { status: 'SAIU_PARA_ENTREGA', rotulo: 'Pronto para retirada' },
  { status: 'ENTREGUE', rotulo: 'Finalizado' },
];

export function rotuloDoStatus(status: StatusEntrega, retirada = false): string {
  if (status === 'AGUARDANDO_PAGAMENTO') {
    return 'Aguardando pagamento';
  }
  if (status === 'CANCELADO') {
    return 'Cancelado';
  }
  return (retirada ? ETAPAS_RETIRADA : ETAPAS_STATUS).find((etapa) => etapa.status === status)?.rotulo ?? status;
}

export interface EnderecoEntrega {
  rua: string;
  numero: string;
  bairro: string;
  complemento: string;
}

export interface ClienteEntrega {
  nome: string;
  telefone: string;
}

export interface ItemPedidoEntrega {
  nome: string;
  quantidade: number;
  subtotal: number;
  tamanho?: TamanhoEntrega | null;
  categoria?: string | null;
  produtoId?: string | null;
  saboresIds?: string[] | null;
  bordaId?: string | null;
  observacao?: string | null;
  promocaoId?: string | null;
  /** Nome da promoção de onde o item veio. */
  promocao?: string | null;
  /** Pontos que o item custou, quando foi trocado por pontos. */
  pontos?: number | null;
  /** Pontos da borda, quando só ela foi trocada por pontos. */
  pontosBorda?: number | null;
}

/** 1300 → "1.300". */
export function formatarPontos(pontos: number): string {
  return pontos.toLocaleString('pt-BR');
}

/** Saldo de pontos do cliente e quando vence. */
export interface PontosEntrega {
  saldo: number;
  venceEm: string | null;
  /** Quantos pontos (os mais antigos) vencem em venceEm. */
  pontosVencendo?: number;
  nivel?: NivelPontos;
}

/** Nível do cliente pelos pedidos entregues nos últimos meses; quanto mais alto, mais pontos por real. */
export interface NivelPontos {
  nome: string;
  pontosPorReal: number;
  pedidos: number;
  meses: number;
  proximo: string | null;
  pedidosDoProximo: number | null;
  faixas: { nome: string; pedidos: number; pontosPorReal: number }[];
}

/** 1.25 → "1,25". */
export function formatarPorReal(valor: number): string {
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export interface PedidoEntrega {
  id: string;
  criadoEm: string;
  status: StatusEntrega;
  itens: ItemPedidoEntrega[];
  endereco: string | null;
  inicioPreparo?: string | null;
  finalizadoEm?: string | null;
  entregueEm?: string | null;
  canceladoEm?: string | null;
  pagamentoConfirmadoEm?: string | null;
  trocoPara?: number | null;
  /** Cartão passado na maquininha na entrega/retirada, em vez do link de pagamento. */
  cartaoNaEntrega?: boolean;
  pagamento: FormaPagamentoEntrega;
  observacao: string;
  subtotal: number;
  taxa: number;
  total: number;
  retirada?: boolean;
  pontosUsados?: number;
  /** Pontos que o pedido rende quando for entregue e pago. */
  pontosQueRende?: number;
  /** Pontos que o pedido rendeu (null enquanto não rendeu). */
  pontosGanhos?: number | null;
}


export interface TemposDelivery {
  entregaMin: number;
  retiradaMin: number;
}

export interface ProdutoApi {
  id: string;
  nome: string;
  descricao: string;
  preco: number | null;
  precoMedia: number | null;
  precoGrande: number | null;
  categoria: string;
  disponivel: boolean;
  cardapioDePontos?: boolean;
  /** Valor em pontos (null fora do cardápio de pontos). */
  pontos?: number | null;
  pontosMedia?: number | null;
  pontosGrande?: number | null;
  /** Na pizza grande por pontos, quanto ainda se paga em dinheiro. */
  dinheiroGrande?: number | null;
}

export type GrupoCardapio = 'Pizza' | 'Calzone' | 'Bebidas' | 'Outros';

export type TipoPizzaEntrega = 'salgada' | 'doce';

export type TipoCalzoneEntrega = 'salgado' | 'doce';

const CALZONES_DOCES = ['banoffe', 'chococream', 'chocolate'];

export function tipoDoCalzone(nome: string): TipoCalzoneEntrega {
  const minuscula = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return CALZONES_DOCES.includes(minuscula) ? 'doce' : 'salgado';
}

export interface LinhaCardapio {
  chave: string;
  tipoPizza: TipoPizzaEntrega | null;
  produtoId: string;
  nome: string;
  descricao: string;
  grupo: GrupoCardapio;
  tamanho: TamanhoEntrega | null;
  rotulo: string;
  preco: number;
  /** Valor em pontos; null se não está no cardápio de pontos. */
  pontos: number | null;
  /** Parte em dinheiro quando trocado por pontos (só a pizza grande tem). */
  dinheiro?: number;
}

export function grupoDaCategoria(categoria: string): GrupoCardapio | 'Borda' {
  const minuscula = categoria.toLowerCase();
  if (minuscula.startsWith('pizza')) {
    return 'Pizza';
  }
  if (minuscula.startsWith('borda')) {
    return 'Borda';
  }
  if (minuscula.startsWith('calzone')) {
    return 'Calzone';
  }
  if (minuscula.startsWith('beb')) {
    return 'Bebidas';
  }
  return 'Outros';
}

export function bebidaDeEntrega(nome: string): boolean {
  const minuscula = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return /refrigerante 1l|lt 350ml|agua/.test(minuscula);
}

export function linhasDoCardapio(produtos: ProdutoApi[]): LinhaCardapio[] {
  return produtos
    .filter((produto) => produto.disponivel && grupoDaCategoria(produto.categoria) !== 'Borda')
    .filter((produto) => grupoDaCategoria(produto.categoria) !== 'Bebidas' || bebidaDeEntrega(produto.nome))
    .flatMap((produto): LinhaCardapio[] => {
      const grupo = grupoDaCategoria(produto.categoria) as GrupoCardapio;
      const base = { produtoId: produto.id, nome: produto.nome, descricao: produto.descricao, grupo };
      if (grupo === 'Pizza') {
        const tipoPizza: TipoPizzaEntrega = produto.categoria.toLowerCase().includes('doce') ? 'doce' : 'salgada';
        return [
          { ...base, tipoPizza, chave: `${produto.id}|MEDIA`, tamanho: 'MEDIA', rotulo: 'Média', preco: produto.precoMedia ?? 0, pontos: produto.pontosMedia ?? null },
          { ...base, tipoPizza, chave: `${produto.id}|GRANDE`, tamanho: 'GRANDE', rotulo: 'Grande', preco: produto.precoGrande ?? 0, pontos: produto.pontosGrande ?? null, dinheiro: produto.dinheiroGrande ?? 0 },
        ];
      }
      return [{ ...base, tipoPizza: null, chave: produto.id, tamanho: null, rotulo: '', preco: produto.preco ?? 0, pontos: produto.pontos ?? null }];
    });
}

export interface BordaEntrega {
  id: string;
  nome: string;
  preco: number;
  /** Valor em pontos; null se não está no cardápio de pontos. */
  pontos: number | null;
}

export function bordasDoCardapio(produtos: ProdutoApi[]): BordaEntrega[] {
  return produtos
    .filter((produto) => produto.disponivel && grupoDaCategoria(produto.categoria) === 'Borda')
    .map((produto) => ({ id: produto.id, nome: produto.nome, preco: produto.preco ?? 0, pontos: produto.pontos ?? null }));
}

/** Forma de pagamento como o cliente e a equipe leem, incluindo o cartão na maquininha. */
export function rotuloPagamentoDoPedido(pedido: Pick<PedidoEntrega, 'pagamento' | 'cartaoNaEntrega'>): string {
  return pedido.pagamento === 'CARTAO' && pedido.cartaoNaEntrega ? 'Cartão na maquininha' : ROTULO_PAGAMENTO[pedido.pagamento];
}

/** Pix e cartão pelo link são pagos no ato do pedido; cartão na maquininha é cobrado na entrega. */
export function pagaNoAtoDoPedido(pedido: Pick<PedidoEntrega, 'pagamento' | 'cartaoNaEntrega'>): boolean {
  return pedido.pagamento === 'PIX' || (pedido.pagamento === 'CARTAO' && !pedido.cartaoNaEntrega);
}
