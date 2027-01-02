import { describe, expect, it } from 'vitest';
import { COLUNAS, linhaDupla, montarPreContaEscPos, quebrar, semAcento } from './pre-conta-escpos';

function texto(bytes: Uint8Array): string {
  return String.fromCharCode(...bytes);
}

const dados = {
  mesa: 'Mesa 5',
  itens: [
    { nome: 'Calabresa', quantidade: 1, precoUnitario: 60, subtotal: 60, categoria: 'Pizza salgada', tamanho: 'GRANDE' as const },
    { nome: 'Coca-Cola 2L', quantidade: 2, precoUnitario: 12, subtotal: 24, categoria: 'Bebidas' },
    { nome: 'Item cancelado', quantidade: 1, precoUnitario: 10, subtotal: 10, status: 'CANCELADO' },
  ],
  total: 84,
  pessoas: 2,
  emitidaEm: new Date(2027, 0, 2, 20, 5),
};

describe('montarPreContaEscPos', () => {
  it('monta o recibo de 58mm com itens, total e divisão', () => {
    const cupom = texto(montarPreContaEscPos(dados));

    expect(cupom.startsWith('\x1b@')).toBe(true);
    expect(cupom).toContain('RECIBO - MESA 5');
    expect(cupom).toContain('02/01/2027 20:05');
    expect(cupom).toContain('1x Pizza G - Calabresa');
    expect(cupom).toContain('2x Coca-Cola 2L');
    expect(cupom).not.toContain('Item cancelado');
    expect(cupom).toContain(linhaDupla('TOTAL', 'R$ 84,00'));
    expect(cupom).toContain('Dividido por 2');
    expect(cupom).toContain('Nao e documento fiscal.');
  });

  it('usa a logo em imagem quando informada', () => {
    const logo = { largura: 8, altura: 1, bits: new Uint8Array([0xff]) };
    const cupom = texto(montarPreContaEscPos(dados, logo));

    expect(cupom).toContain('\x1dv0\x00\x01\x00\x01\x00\xff');
    expect(cupom).not.toContain('PEDE PIZZA');
  });
});

describe('formatação do cupom', () => {
  it('tira acentos e símbolos que a impressora não conhece', () => {
    expect(semAcento('Não é · Preferência')).toBe('Nao e - Preferencia');
  });

  it('alinha o valor à direita nas 32 colunas', () => {
    expect(linhaDupla('TOTAL', 'R$ 84,00')).toHaveLength(COLUNAS);
  });

  it('quebra descrições longas sem passar de 32 colunas', () => {
    const linhas = quebrar('1x Pizza G - Frango com catupiry e bacon crocante especial');
    expect(linhas.length).toBeGreaterThan(1);
    linhas.forEach((linha) => expect(linha.length).toBeLessThanOrEqual(COLUNAS));
  });
});
