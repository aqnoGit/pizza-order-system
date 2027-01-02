import { DadosPreConta, tipoDoItem } from './pre-conta';

/*
 * Recibo da mesa em comandos ESC/POS para impressora térmica de 58mm (32 colunas).
 * O texto sai sem acento: as impressoras baratas variam na tabela de caracteres e
 * acento errado vira símbolo estranho no papel.
 */

export const COLUNAS = 32;
/** Largura da cabeça de impressão de 58mm, em pontos. */
const PONTOS_LARGURA = 384;

const ESC = 0x1b;
const GS = 0x1d;

/** Logo já convertida em preto e branco (1 bit por ponto), largura múltipla de 8. */
export interface LogoRaster {
  largura: number;
  altura: number;
  bits: Uint8Array;
}

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function semAcento(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[·•]/g, '-')
    .replace(/[^\x20-\x7e\n]/g, '');
}

function valor(numero: number): string {
  return semAcento(reais.format(numero));
}

/** Texto à esquerda e à direita na mesma linha, completando com espaços. */
export function linhaDupla(esquerda: string, direita: string, colunas = COLUNAS): string {
  const espaco = colunas - esquerda.length - direita.length;
  return espaco >= 1 ? `${esquerda}${' '.repeat(espaco)}${direita}` : `${esquerda}\n${' '.repeat(Math.max(0, colunas - direita.length))}${direita}`;
}

/** Quebra o texto em linhas de até `colunas` caracteres, sem cortar palavras quando dá. */
export function quebrar(texto: string, colunas = COLUNAS): string[] {
  const linhas: string[] = [];
  let atual = '';
  for (const palavra of texto.split(/\s+/).filter(Boolean)) {
    if (!atual) {
      atual = palavra;
    } else if (atual.length + 1 + palavra.length <= colunas) {
      atual += ` ${palavra}`;
    } else {
      linhas.push(atual);
      atual = palavra;
    }
    while (atual.length > colunas) {
      linhas.push(atual.slice(0, colunas));
      atual = atual.slice(colunas);
    }
  }
  if (atual) {
    linhas.push(atual);
  }
  return linhas;
}

function dataHora(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${dois(data.getDate())}/${dois(data.getMonth() + 1)}/${data.getFullYear()} ${dois(data.getHours())}:${dois(data.getMinutes())}`;
}

class Cupom {
  private readonly bytes: number[] = [ESC, 0x40]; // reinicia a impressora

  comando(...codigos: number[]): this {
    this.bytes.push(...codigos);
    return this;
  }

  centro(): this {
    return this.comando(ESC, 0x61, 1);
  }

  esquerda(): this {
    return this.comando(ESC, 0x61, 0);
  }

  negrito(ligado: boolean): this {
    return this.comando(ESC, 0x45, ligado ? 1 : 0);
  }

  /** Letra em altura e largura dobradas (ligado) ou normal. */
  grande(ligado: boolean): this {
    return this.comando(GS, 0x21, ligado ? 0x11 : 0x00);
  }

  texto(conteudo: string): this {
    for (const caractere of semAcento(conteudo)) {
      this.bytes.push(caractere.charCodeAt(0));
    }
    return this;
  }

  linha(conteudo = ''): this {
    return this.texto(conteudo).comando(0x0a);
  }

  tracejado(): this {
    return this.linha('-'.repeat(COLUNAS));
  }

  /** Imagem em preto e branco (GS v 0). */
  imagem(logo: LogoRaster): this {
    const bytesPorLinha = logo.largura / 8;
    this.comando(GS, 0x76, 0x30, 0, bytesPorLinha & 0xff, bytesPorLinha >> 8, logo.altura & 0xff, logo.altura >> 8);
    logo.bits.forEach((byte) => this.bytes.push(byte));
    return this.comando(0x0a);
  }

  /** Avança o papel para dar para destacar. */
  avancar(linhas: number): this {
    return this.comando(ESC, 0x64, linhas);
  }

  gerar(): Uint8Array {
    return Uint8Array.from(this.bytes);
  }
}

/** Monta o recibo da mesa em ESC/POS, no mesmo conteúdo do recibo impresso pela tela. */
export function montarPreContaEscPos(dados: DadosPreConta, logo: LogoRaster | null = null): Uint8Array {
  const cupom = new Cupom().centro();
  if (logo) {
    cupom.imagem(logo);
  } else {
    cupom.negrito(true).grande(true).linha('PEDE PIZZA').grande(false).negrito(false);
  }
  cupom.linha(`RECIBO - ${dados.mesa.toUpperCase()}`).linha(dataHora(dados.emitidaEm)).esquerda().tracejado();

  dados.itens
    .filter((item) => item.status !== 'CANCELADO')
    .forEach((item) => {
      const tipo = tipoDoItem(item);
      const descricao = `${item.quantidade}x ${tipo ? `${tipo} - ` : ''}${semAcento(item.nome)}`;
      const preco = valor(item.subtotal);
      const linhas = quebrar(descricao);
      const ultima = linhas.pop() ?? '';
      linhas.forEach((linha) => cupom.linha(linha));
      cupom.linha(linhaDupla(ultima, preco));
    });

  cupom.tracejado().negrito(true).linha(linhaDupla('TOTAL', valor(dados.total))).negrito(false);
  if (dados.pessoas > 1) {
    cupom.linha(linhaDupla(`Dividido por ${dados.pessoas}`, `${valor(dados.total / dados.pessoas)} cada`));
  }
  return cupom.tracejado().centro().linha('Nao e documento fiscal.').linha('Obrigado pela preferencia!').avancar(4).gerar();
}

/** Converte a logo em preto e branco na largura certa para a impressora. Sem logo, devolve null. */
export async function carregarLogoRaster(caminho = '/logo-pede-pizza.png', largura = 256): Promise<LogoRaster | null> {
  try {
    const imagem = new Image();
    imagem.src = caminho;
    await imagem.decode();
    const larguraFinal = Math.min(PONTOS_LARGURA, Math.ceil(largura / 8) * 8);
    const altura = Math.round((larguraFinal * imagem.naturalHeight) / imagem.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = larguraFinal;
    canvas.height = altura;
    const contexto = canvas.getContext('2d');
    if (!contexto) {
      return null;
    }
    contexto.fillStyle = '#ffffff';
    contexto.fillRect(0, 0, larguraFinal, altura);
    contexto.drawImage(imagem, 0, 0, larguraFinal, altura);
    const pixels = contexto.getImageData(0, 0, larguraFinal, altura).data;
    const bits = new Uint8Array((larguraFinal / 8) * altura);
    for (let y = 0; y < altura; y++) {
      for (let x = 0; x < larguraFinal; x++) {
        const i = (y * larguraFinal + x) * 4;
        const luz = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        if (luz < 160) {
          bits[y * (larguraFinal / 8) + (x >> 3)] |= 0x80 >> (x & 7);
        }
      }
    }
    return { largura: larguraFinal, altura, bits };
  } catch {
    return null;
  }
}
