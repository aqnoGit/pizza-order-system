/**
 * Monta PDFs simples (A4, Helvetica) sem biblioteca externa, direto no formato PDF 1.4.
 * Oferece texto (normal/negrito, alinhado à esquerda ou à direita), linhas, retângulos e
 * imagens JPEG, com várias páginas.
 */

/** Imagem JPEG já codificada, com o tamanho em pixels. */
export interface ImagemJpeg {
  bytes: Uint8Array;
  largura: number;
  altura: number;
}

export interface Cor {
  r: number;
  g: number;
  b: number;
}

export interface OpcoesTexto {
  tamanho?: number;
  negrito?: boolean;
  cor?: Cor;
  /** Quando verdadeiro, `x` é a borda direita do texto. */
  direita?: boolean;
}

export const LARGURA_PAGINA = 595;
export const ALTURA_PAGINA = 842;

const PRETO: Cor = { r: 0.16, g: 0.16, b: 0.16 };

// Larguras da Helvetica (em milésimos do tamanho da fonte) para os caracteres 32 a 126.
const LARGURAS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833,
  722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556,
  556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334,
  260, 334, 584,
];

function sanitizar(texto: string): string {
  return texto.replace(/[−–—]/g, '-').replace(/[^\x00-\xFF]/g, '?');
}

function escapar(texto: string): string {
  return sanitizar(texto).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/** Largura aproximada do texto em pontos (negrito ~5% mais largo). */
export function larguraTexto(texto: string, tamanho: number, negrito = false): number {
  let total = 0;
  for (const caractere of sanitizar(texto)) {
    const codigo = caractere.normalize('NFD').charCodeAt(0);
    total += codigo >= 32 && codigo <= 126 ? LARGURAS[codigo - 32] : 556;
  }
  return (total / 1000) * tamanho * (negrito ? 1.05 : 1);
}

function cor(c: Cor): string {
  return `${c.r.toFixed(3)} ${c.g.toFixed(3)} ${c.b.toFixed(3)}`;
}

export class DocumentoPdf {
  private readonly paginas: string[][] = [];
  private readonly imagens: ImagemJpeg[] = [];

  constructor() {
    this.novaPagina();
  }

  novaPagina(): void {
    this.paginas.push([]);
  }

  /** `y` é a linha de base do texto, medida a partir do topo da página. */
  texto(x: number, y: number, conteudo: string, opcoes: OpcoesTexto = {}): void {
    const tamanho = opcoes.tamanho ?? 10;
    const negrito = opcoes.negrito ?? false;
    const inicio = opcoes.direita ? x - larguraTexto(conteudo, tamanho, negrito) : x;
    this.atual().push(
      `BT ${cor(opcoes.cor ?? PRETO)} rg /${negrito ? 'F2' : 'F1'} ${tamanho} Tf ${inicio.toFixed(2)} ${(ALTURA_PAGINA - y).toFixed(2)} Td (${escapar(conteudo)}) Tj ET`,
    );
  }

  /** Corta o texto com "..." para caber na largura dada. */
  cortar(conteudo: string, largura: number, tamanho: number, negrito = false): string {
    if (larguraTexto(conteudo, tamanho, negrito) <= largura) {
      return conteudo;
    }
    let cortado = conteudo;
    while (cortado.length > 1 && larguraTexto(`${cortado}...`, tamanho, negrito) > largura) {
      cortado = cortado.slice(0, -1);
    }
    return `${cortado.trimEnd()}...`;
  }

  linha(x1: number, y: number, x2: number, c: Cor, espessura = 0.5): void {
    const altura = (ALTURA_PAGINA - y).toFixed(2);
    this.atual().push(`${cor(c)} RG ${espessura} w ${x1} ${altura} m ${x2} ${altura} l S`);
  }

  /** `y` é o topo do retângulo, medido a partir do topo da página. */
  retangulo(x: number, y: number, largura: number, altura: number, c: Cor): void {
    this.atual().push(`${cor(c)} rg ${x} ${(ALTURA_PAGINA - y - altura).toFixed(2)} ${largura} ${altura} re f`);
  }

  /** Desenha a imagem com o canto superior esquerdo em (x, y), medido a partir do topo. */
  imagem(imagem: ImagemJpeg, x: number, y: number, largura: number, altura: number): void {
    let indice = this.imagens.indexOf(imagem);
    if (indice < 0) {
      indice = this.imagens.push(imagem) - 1;
    }
    this.atual().push(`q ${largura} 0 0 ${altura} ${x} ${(ALTURA_PAGINA - y - altura).toFixed(2)} cm /Im${indice + 1} Do Q`);
  }

  gerar(): Uint8Array {
    const total = this.paginas.length;
    const primeiraImagem = 5 + total * 2;
    const xobjetos = this.imagens.length
      ? ` /XObject << ${this.imagens.map((_, i) => `/Im${i + 1} ${primeiraImagem + i} 0 R`).join(' ')} >>`
      : '';
    // Objetos: 1 catálogo, 2 páginas, 3 e 4 fontes, um par (página, conteúdo) por página e as imagens.
    const objetos: string[] = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      `<< /Type /Pages /Kids [${this.paginas.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] /Count ${total} >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    ];
    this.paginas.forEach((comandos, i) => {
      const fluxo = comandos.join('\n');
      objetos.push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA_PAGINA} ${ALTURA_PAGINA}] /Contents ${6 + i * 2} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xobjetos} >> >>`,
      );
      objetos.push(`<< /Length ${fluxo.length} >>\nstream\n${fluxo}\nendstream`);
    });
    this.imagens.forEach((imagem) => {
      let binario = '';
      imagem.bytes.forEach((byte) => (binario += String.fromCharCode(byte)));
      objetos.push(
        `<< /Type /XObject /Subtype /Image /Width ${imagem.largura} /Height ${imagem.altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imagem.bytes.length} >>\nstream\n${binario}\nendstream`,
      );
    });

    let pdf = '%PDF-1.4\n';
    const posicoes: number[] = [];
    objetos.forEach((objeto, indice) => {
      posicoes.push(pdf.length);
      pdf += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
    });

    const posicaoXref = pdf.length;
    pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
    posicoes.forEach((posicao) => {
      pdf += `${String(posicao).padStart(10, '0')} 00000 n \n`;
    });
    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${posicaoXref}\n%%EOF\n`;

    return Uint8Array.from(pdf, (caractere) => caractere.charCodeAt(0) & 0xff);
  }

  private atual(): string[] {
    return this.paginas[this.paginas.length - 1];
  }
}
