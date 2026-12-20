import { Produto } from '../cardapio.service';

/**
 * Partes fixas do cardápio impresso (as que não estão no sistema). Os QR codes são as mesmas
 * imagens do cardápio em PDF, em public/cardapio.
 */
export const CARDAPIO_IMPRESSO = {
  subtitulo: 'Escolha até 2 sabores diferentes!',
  formasDePagamento: 'Cartão Débito/Crédito, cédulas ou PIX',
  pix: { qrCode: '/cardapio/qr-pix.png', chave: '36.107.615/0001-69', nome: 'Cristiane Santos de Aquino Rios' },
  wifi: { qrCode: '/cardapio/qr-wifi.png', rede: 'PEDE PIZZA', senha: 'janeiro2018' },
  almoco: {
    quando: 'Aos Domingos, a partir das 11h',
    chamada: 'Venha almoçar com a gente!',
    pratos: [
      'À Milanesa de Frango',
      'Escondidinho de Carne e Requeijão Cremoso',
      'Filé de Frango à Parmegiana',
      'Strogonoff de Frango',
      'Lasanha',
    ],
    rodape: '- Consultar preços e disponibilidade -',
  },
};

export interface PizzaImpressa {
  nome: string;
  descricao: string;
  media: number;
  grande: number;
  /** Cadastrada há pouco: sai com o selo "NOVO!". */
  novo: boolean;
}

/** Por quantos dias um sabor recém-cadastrado sai como "NOVO!". */
export const DIAS_COMO_NOVO = 60;

export function ehNovo(criadoEm: string | null | undefined, agora: Date): boolean {
  if (!criadoEm) {
    return false;
  }
  const dias = (agora.getTime() - new Date(criadoEm).getTime()) / 86_400_000;
  return dias >= 0 && dias <= DIAS_COMO_NOVO;
}

export interface LinhaImpressa {
  nome: string;
  preco: number;
}

/** Bebida com um preço só ("Refrigerante 1L") ou com tamanhos embaixo ("Suco de Cupuaçu" → 250mL, 1L). */
export interface BebidaImpressa {
  nome: string;
  preco: number | null;
  tamanhos: LinhaImpressa[];
}

/** "R$51,00", como no cardápio impresso. */
export function precoImpresso(valor: number): string {
  return 'R$' + valor.toFixed(2).replace('.', ',');
}

/** Por nome; os que começam com número ("4 Queijos") vão para o fim, como no impresso. */
const porNome = (a: { nome: string }, b: { nome: string }) => {
  const numeroA = /^\d/.test(a.nome);
  const numeroB = /^\d/.test(b.nome);
  if (numeroA !== numeroB) {
    return numeroA ? 1 : -1;
  }
  return a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true });
};

/** O que vai para o salão: disponível e marcado para o salão. */
export function produtosDoSalao(produtos: Produto[]): Produto[] {
  return produtos.filter((produto) => produto.disponivel && produto.canais.salao);
}

export function pizzasImpressas(
  produtos: Produto[],
  categoria: 'Pizza salgada' | 'Pizza doce',
  agora = new Date(),
): PizzaImpressa[] {
  return produtos
    .filter((produto) => produto.categoria === categoria)
    .map((produto) => ({
      nome: produto.nome,
      descricao: produto.descricao,
      media: produto.precosPizza.media ?? 0,
      grande: produto.precosPizza.grande ?? 0,
      novo: ehNovo(produto.criadoEm, agora),
    }))
    .sort(porNome);
}

/** Bordas de mesmo preço numa linha só: "Catupiry Original ou Cheddar". */
export function bordasImpressas(produtos: Produto[]): LinhaImpressa[] {
  const porPreco = new Map<number, string[]>();
  for (const borda of produtos.filter((produto) => produto.categoria === 'Bordas Recheadas')) {
    const preco = borda.precoUnitario ?? 0;
    porPreco.set(preco, [...(porPreco.get(preco) ?? []), borda.nome]);
  }
  return [...porPreco.entries()]
    .sort(([a], [b]) => a - b)
    .map(([preco, nomes]) => ({ nome: juntarComOu(nomes.sort((a, b) => a.localeCompare(b, 'pt-BR'))), preco }));
}

function juntarComOu(nomes: string[]): string {
  return nomes.length <= 1 ? (nomes[0] ?? '') : `${nomes.slice(0, -1).join(', ')} ou ${nomes[nomes.length - 1]}`;
}

const TAMANHO_NO_FIM = /^(.*\S)\s+(\d+(?:[.,]\d+)?\s?(?:ml|l))$/i;

/**
 * Bebidas por nome. Quando duas ou mais têm o mesmo nome e só mudam no tamanho do fim
 * ("Suco de Cupuaçu 250mL" e "Suco de Cupuaçu 1L"), viram uma linha com os tamanhos embaixo.
 */
export function bebidasImpressas(produtos: Produto[]): BebidaImpressa[] {
  const bebidas = produtos.filter((produto) => produto.categoria === 'Bebidas');
  const grupos = new Map<string, LinhaImpressa[]>();
  for (const bebida of bebidas) {
    const partes = TAMANHO_NO_FIM.exec(bebida.nome.trim());
    if (partes) {
      grupos.set(partes[1], [...(grupos.get(partes[1]) ?? []), { nome: partes[2], preco: bebida.precoUnitario ?? 0 }]);
    }
  }
  const agrupadas = new Set([...grupos.entries()].filter(([, tamanhos]) => tamanhos.length > 1).map(([nome]) => nome));
  const linhas: BebidaImpressa[] = [];
  for (const bebida of bebidas) {
    const base = TAMANHO_NO_FIM.exec(bebida.nome.trim())?.[1];
    if (base && agrupadas.has(base)) {
      continue;
    }
    linhas.push({ nome: bebida.nome, preco: bebida.precoUnitario ?? 0, tamanhos: [] });
  }
  for (const nome of agrupadas) {
    const tamanhos = (grupos.get(nome) ?? []).sort((a, b) => a.preco - b.preco);
    linhas.push({ nome, preco: null, tamanhos });
  }
  // Primeiro as de preço único (como no impresso), depois as com tamanhos; cada parte por nome.
  return [...linhas.filter((linha) => linha.preco !== null).sort(porNome), ...linhas.filter((linha) => linha.preco === null).sort(porNome)];
}
