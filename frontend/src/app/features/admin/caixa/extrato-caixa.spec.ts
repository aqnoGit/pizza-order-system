import { describe, expect, it } from 'vitest';
import { ResumoCaixa } from './caixa.service';
import { gerarExtratoCaixa } from './extrato-caixa';

function caixa(entradas: number, saidas: number): ResumoCaixa {
  return {
    id: 'c1',
    status: 'FECHADO',
    responsavel: 'admin',
    abertoEm: '2026-12-30T18:00:00',
    fechadoEm: '2026-12-30T23:30:00',
    fundoAbertura: 100,
    entradasPorForma: [{ formaPagamento: 'PIX', valor: entradas * 10 }],
    totalEntradas: entradas * 10,
    entradas: Array.from({ length: entradas }, (_, i) => ({
      id: `e${i}`,
      valor: 10,
      formaPagamento: 'PIX' as const,
      descricao: `Mesa ${i + 1}`,
      registradaEm: '2026-12-30T19:00:00',
      manual: false,
    })),
    saidas: Array.from({ length: saidas }, (_, i) => ({
      id: `s${i}`,
      valor: 5,
      motivo: 'Compra de gás',
      registradaEm: '2026-12-30T20:00:00',
    })),
    totalSaidas: saidas * 5,
    esperadoEmCaixa: 100 + entradas * 10 - saidas * 5,
    valorContado: 100,
    observacao: null,
  };
}

function texto(bytes: Uint8Array): string {
  return String.fromCharCode(...bytes);
}

describe('gerarExtratoCaixa', () => {
  it('gera um PDF com os lançamentos de entrada e saída', () => {
    const pdf = texto(gerarExtratoCaixa([caixa(2, 1)], 'Hoje'));

    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf).toContain('(Extrato de caixa)');
    expect(pdf).toContain('(Mesa 1)');
    expect(pdf).toContain('(Compra de g\xE1s)');
    expect(pdf).toContain('/Count 1');
  });

  it('quebra em várias páginas quando há muitos lançamentos', () => {
    const pdf = texto(gerarExtratoCaixa([caixa(80, 0), caixa(10, 2)], 'Todo o histórico'));

    expect(pdf).toMatch(/\/Count [2-9]/);
    expect(pdf).toContain('continua\xE7\xE3o');
  });

  it('coloca a logo no topo quando informada', () => {
    const logo = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), largura: 10, altura: 5 };
    const pdf = texto(gerarExtratoCaixa([caixa(1, 0)], 'Hoje', logo));

    expect(pdf).toContain('/Subtype /Image /Width 10 /Height 5');
    expect(pdf).toContain('/Im1 Do');
  });

  it('avisa quando não há caixa no período', () => {
    expect(texto(gerarExtratoCaixa([], 'Hoje'))).toContain('Nenhum caixa no per\xEDodo.');
  });
});
