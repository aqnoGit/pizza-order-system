import { Cor, DocumentoPdf, ImagemJpeg, LARGURA_PAGINA } from './gerar-pdf';
import { FormaPagamento, ResumoCaixa } from './caixa.service';

/**
 * Extrato do caixa em PDF, no estilo de fatura: resumo de cada turno, entradas por forma
 * de pagamento e todos os lançamentos (entradas e saídas) em ordem de horário.
 */

const MARGEM = 40;
const DIREITA = LARGURA_PAGINA - MARGEM;
const LARGURA_UTIL = DIREITA - MARGEM;
const TOPO = 50;
const LIMITE = 800;

const VINHO: Cor = { r: 0.361, g: 0.086, b: 0.086 };
const TEXTO: Cor = { r: 0.165, g: 0.165, b: 0.165 };
const CINZA: Cor = { r: 0.42, g: 0.42, b: 0.42 };
const LINHA: Cor = { r: 0.898, g: 0.898, b: 0.898 };
const FUNDO: Cor = { r: 0.961, g: 0.961, b: 0.961 };
const FUNDO_VINHO: Cor = { r: 0.98, g: 0.953, b: 0.953 };

const NOMES_FORMA: Record<FormaPagamento, string> = {
  PIX: 'Pix',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
  EM_ABERTO: 'Em aberto',
};

// Colunas da tabela de lançamentos.
const COL_HORA = MARGEM + 8;
const COL_DESCRICAO = MARGEM + 58;
const COL_PAGAMENTO = MARGEM + 330;
const COL_VALOR = DIREITA - 8;

interface Lancamento {
  quando: string | null;
  descricao: string;
  pagamento: string;
  valor: number;
  saida: boolean;
}

function reais(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function dois(numero: number): string {
  return String(numero).padStart(2, '0');
}

function data(iso: string): string {
  const d = new Date(iso);
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function hora(iso: string | null): string {
  if (!iso) {
    return '--:--';
  }
  const d = new Date(iso);
  return `${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

function lancamentosDoCaixa(caixa: ResumoCaixa): Lancamento[] {
  const entradas: Lancamento[] = caixa.entradas.map((e) => ({
    quando: e.registradaEm,
    descricao: e.descricao,
    pagamento: e.formaPagamento ? NOMES_FORMA[e.formaPagamento] : '-',
    valor: e.valor,
    saida: false,
  }));
  const saidas: Lancamento[] = caixa.saidas.map((s) => ({
    quando: s.registradaEm,
    descricao: s.motivo,
    pagamento: 'Saída',
    valor: s.valor,
    saida: true,
  }));
  return [...entradas, ...saidas].sort((a, b) => (a.quando ?? '').localeCompare(b.quando ?? ''));
}

class Extrato {
  private readonly pdf = new DocumentoPdf();
  private y = TOPO;

  constructor(
    private readonly caixas: ResumoCaixa[],
    private readonly periodo: string,
    private readonly logo: ImagemJpeg | null,
  ) {}

  gerar(): Uint8Array {
    this.cabecalho();
    if (this.caixas.length === 0) {
      this.pdf.retangulo(MARGEM, this.y, LARGURA_UTIL, 40, FUNDO);
      this.pdf.texto(MARGEM + 14, this.y + 24, 'Nenhum caixa no período.', { tamanho: 9.5, cor: CINZA });
      return this.pdf.gerar();
    }
    if (this.caixas.length > 1) {
      this.resumoDoPeriodo();
    }
    this.caixas.forEach((caixa) => this.caixa(caixa));
    return this.pdf.gerar();
  }

  private cabecalho(): void {
    const agora = new Date().toISOString();
    // Faixa do topo: logo à esquerda; título, período e data à direita, centralizados na altura da logo.
    const altura = 36;
    if (this.logo) {
      this.pdf.imagem(this.logo, MARGEM, this.y, (altura * this.logo.largura) / this.logo.altura, altura);
    }
    this.pdf.texto(DIREITA, this.y + 12, 'Extrato de caixa', { tamanho: 13, negrito: true, direita: true });
    this.pdf.texto(DIREITA, this.y + 24, this.periodo, { tamanho: 8.5, cor: CINZA, direita: true });
    this.pdf.texto(DIREITA, this.y + 35, `Gerado em ${data(agora)} às ${hora(agora)}`, { tamanho: 8.5, cor: CINZA, direita: true });
    this.y += altura + 14;
    this.pdf.linha(MARGEM, this.y, DIREITA, LINHA, 0.8);
    this.y += 22;
  }

  private resumoDoPeriodo(): void {
    const entradas = this.caixas.reduce((soma, c) => soma + c.totalEntradas, 0);
    const saidas = this.caixas.reduce((soma, c) => soma + c.totalSaidas, 0);
    const colunas: [string, string][] = [
      ['Caixas', String(this.caixas.length)],
      ['Entradas', reais(entradas)],
      ['Saídas', reais(saidas)],
      ['Entradas - saídas', reais(entradas - saidas)],
    ];
    const altura = 46;
    this.pdf.retangulo(MARGEM, this.y, LARGURA_UTIL, altura, FUNDO_VINHO);
    const largura = LARGURA_UTIL / colunas.length;
    colunas.forEach(([rotulo, valor], i) => {
      const x = MARGEM + 14 + i * largura;
      this.pdf.texto(x, this.y + 17, rotulo, { tamanho: 8.5, cor: CINZA });
      this.pdf.texto(x, this.y + 34, valor, { tamanho: 12, negrito: true, cor: i === 3 ? VINHO : TEXTO });
    });
    this.y += altura + 22;
  }

  private caixa(caixa: ResumoCaixa): void {
    this.garantir(150);

    // Faixa do turno.
    this.pdf.retangulo(MARGEM, this.y, LARGURA_UTIL, 26, FUNDO);
    this.pdf.texto(MARGEM + 10, this.y + 17, `Caixa de ${data(caixa.abertoEm)}`, { tamanho: 11, negrito: true });
    const turno = caixa.fechadoEm
      ? `Aberto às ${hora(caixa.abertoEm)} · Fechado às ${hora(caixa.fechadoEm)}`
      : `Aberto às ${hora(caixa.abertoEm)} · Em andamento`;
    const responsavel = caixa.responsavel ? ` · ${caixa.responsavel}` : '';
    this.pdf.texto(DIREITA - 10, this.y + 17, `${turno}${responsavel}`, { tamanho: 9, cor: CINZA, direita: true });
    this.y += 40;

    // Resumo à esquerda, entradas por pagamento à direita.
    const meio = MARGEM + LARGURA_UTIL / 2;
    const inicio = this.y;
    const resumo: [string, string, boolean][] = [
      ['Fundo de abertura', reais(caixa.fundoAbertura), false],
      ['Entradas', `+ ${reais(caixa.totalEntradas)}`, false],
      ['Saídas', `- ${reais(caixa.totalSaidas)}`, false],
      ['Esperado em caixa', reais(caixa.esperadoEmCaixa), true],
    ];
    if (caixa.valorContado !== null) {
      resumo.push(['Valor contado', reais(caixa.valorContado), false]);
      const diferenca = caixa.valorContado - caixa.esperadoEmCaixa;
      resumo.push(['Diferença', `${diferenca > 0 ? '+ ' : diferenca < 0 ? '- ' : ''}${reais(Math.abs(diferenca))}`, false]);
    }
    this.pdf.texto(MARGEM, this.y, 'RESUMO', { tamanho: 8, negrito: true, cor: CINZA });
    let yEsquerda = this.y + 16;
    resumo.forEach(([rotulo, valor, destaque]) => {
      this.pdf.texto(MARGEM, yEsquerda, rotulo, { tamanho: 9.5, negrito: destaque });
      this.pdf.texto(meio - 20, yEsquerda, valor, { tamanho: 9.5, negrito: destaque, cor: destaque ? VINHO : TEXTO, direita: true });
      yEsquerda += 15;
    });

    const porForma = (forma: FormaPagamento): number =>
      caixa.entradasPorForma.find((e) => e.formaPagamento === forma)?.valor ?? 0;
    const formas: FormaPagamento[] = ['PIX', 'CARTAO', 'DINHEIRO'];
    if (porForma('EM_ABERTO') > 0) {
      formas.push('EM_ABERTO');
    }
    this.pdf.texto(meio + 20, this.y, 'ENTRADAS POR PAGAMENTO', { tamanho: 8, negrito: true, cor: CINZA });
    let yDireita = this.y + 16;
    formas.forEach((forma) => {
      this.pdf.texto(meio + 20, yDireita, NOMES_FORMA[forma], { tamanho: 9.5 });
      this.pdf.texto(DIREITA, yDireita, reais(porForma(forma)), { tamanho: 9.5, direita: true });
      yDireita += 15;
    });

    this.y = Math.max(yEsquerda, yDireita, inicio) + 12;

    // Lançamentos.
    const lancamentos = lancamentosDoCaixa(caixa);
    this.garantir(60);
    this.pdf.texto(MARGEM, this.y, 'LANÇAMENTOS', { tamanho: 8, negrito: true, cor: CINZA });
    this.y += 8;
    this.cabecalhoTabela();

    if (lancamentos.length === 0) {
      this.pdf.texto(COL_HORA, this.y + 13, 'Nenhum lançamento neste turno.', { tamanho: 9, cor: CINZA });
      this.y += 20;
    }
    lancamentos.forEach((lancamento) => {
      if (this.y + 18 > LIMITE) {
        this.pdf.novaPagina();
        this.y = TOPO;
        this.pdf.texto(MARGEM, this.y, `Caixa de ${data(caixa.abertoEm)} (continuação)`, { tamanho: 8, negrito: true, cor: CINZA });
        this.y += 8;
        this.cabecalhoTabela();
      }
      const base = this.y + 12;
      this.pdf.texto(COL_HORA, base, hora(lancamento.quando), { tamanho: 9, cor: CINZA });
      this.pdf.texto(COL_DESCRICAO, base, this.pdf.cortar(lancamento.descricao, COL_PAGAMENTO - COL_DESCRICAO - 12, 9), { tamanho: 9 });
      this.pdf.texto(COL_PAGAMENTO, base, lancamento.pagamento, { tamanho: 9, cor: lancamento.saida ? VINHO : CINZA });
      this.pdf.texto(COL_VALOR, base, `${lancamento.saida ? '-' : '+'} ${reais(lancamento.valor)}`, {
        tamanho: 9,
        negrito: lancamento.saida,
        cor: lancamento.saida ? VINHO : TEXTO,
        direita: true,
      });
      this.y += 18;
      this.pdf.linha(MARGEM, this.y, DIREITA, LINHA);
    });

    // Totais do turno.
    this.garantir(40);
    this.y += 14;
    this.pdf.texto(COL_PAGAMENTO, this.y, 'Total de entradas', { tamanho: 9 });
    this.pdf.texto(COL_VALOR, this.y, `+ ${reais(caixa.totalEntradas)}`, { tamanho: 9, negrito: true, direita: true });
    this.y += 14;
    this.pdf.texto(COL_PAGAMENTO, this.y, 'Total de saídas', { tamanho: 9 });
    this.pdf.texto(COL_VALOR, this.y, `- ${reais(caixa.totalSaidas)}`, { tamanho: 9, negrito: true, cor: VINHO, direita: true });
    this.y += 10;

    if (caixa.observacao) {
      this.garantir(30);
      this.y += 14;
      this.pdf.texto(MARGEM, this.y, this.pdf.cortar(`Observação: ${caixa.observacao}`, LARGURA_UTIL, 9), { tamanho: 9, cor: CINZA });
    }

    this.y += 30;
  }

  private cabecalhoTabela(): void {
    this.pdf.retangulo(MARGEM, this.y, LARGURA_UTIL, 18, FUNDO);
    const base = this.y + 12;
    this.pdf.texto(COL_HORA, base, 'Hora', { tamanho: 8, negrito: true, cor: CINZA });
    this.pdf.texto(COL_DESCRICAO, base, 'Descrição', { tamanho: 8, negrito: true, cor: CINZA });
    this.pdf.texto(COL_PAGAMENTO, base, 'Pagamento', { tamanho: 8, negrito: true, cor: CINZA });
    this.pdf.texto(COL_VALOR, base, 'Valor', { tamanho: 8, negrito: true, cor: CINZA, direita: true });
    this.y += 18;
  }

  private garantir(altura: number): void {
    if (this.y + altura > LIMITE) {
      this.pdf.novaPagina();
      this.y = TOPO;
    }
  }
}

/** Gera o extrato dos caixas informados, em ordem de abertura. */
export function gerarExtratoCaixa(caixas: ResumoCaixa[], periodo: string, logo: ImagemJpeg | null = null): Uint8Array {
  const ordenados = [...caixas].sort((a, b) => a.abertoEm.localeCompare(b.abertoEm));
  return new Extrato(ordenados, periodo, logo).gerar();
}

/** Converte a logo (PNG transparente) em JPEG com fundo branco para ir no PDF. Sem logo, devolve null. */
export async function carregarLogoExtrato(caminho = 'logo-pede-pizza.png', largura = 600): Promise<ImagemJpeg | null> {
  try {
    const imagem = new Image();
    imagem.src = caminho;
    await imagem.decode();
    const altura = Math.round((largura * imagem.naturalHeight) / imagem.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    const contexto = canvas.getContext('2d');
    if (!contexto) {
      return null;
    }
    contexto.fillStyle = '#ffffff';
    contexto.fillRect(0, 0, largura, altura);
    contexto.drawImage(imagem, 0, 0, largura, altura);
    const base64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1] ?? '';
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return bytes.length ? { bytes, largura, altura } : null;
  } catch {
    return null;
  }
}
