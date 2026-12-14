import { montarPreConta } from './pre-conta';

describe('montarPreConta', () => {
  const base = {
    mesa: 'Mesa 03',
    itens: [
      { nome: 'Calabresa <grande>', quantidade: 1, precoUnitario: 63, subtotal: 63, categoria: 'Pizza salgada', tamanho: 'GRANDE' as const },
      { nome: 'Frango', quantidade: 1, precoUnitario: 30, subtotal: 30, categoria: 'Calzone' },
      { nome: 'Água', quantidade: 2, precoUnitario: 4, subtotal: 8, status: 'CANCELADO' },
    ],
    total: 63,
    pessoas: 3,
    emitidaEm: new Date(2026, 11, 14, 20, 5),
  };

  it('lista os itens, o total, a divisão e a data', () => {
    const html = montarPreConta(base);
    expect(html).toContain('RECIBO · MESA 03');
    expect(html).toContain('14/12/2026 20:05');
    expect(html).toContain('Calabresa &lt;grande&gt;');
    expect(html).toContain('Dividido por 3');
    expect(html).toMatch(/R\$\s63,00/);
  });

  it('mostra o tipo e o tamanho de pizzas e calzones', () => {
    const html = montarPreConta(base);
    expect(html).toContain('<b>Pizza G</b> · Calabresa');
    expect(html).toContain('<b>Calzone</b> · Frango');
  });

  it('usa a logo quando informada', () => {
    expect(montarPreConta({ ...base, logoUrl: 'http://x/logo.png' })).toContain('<img class="logo" src="http://x/logo.png"');
    expect(montarPreConta(base)).toContain('<h1>PEDE PIZZA</h1>');
  });

  it('deixa de fora itens cancelados', () => {
    expect(montarPreConta(base)).not.toContain('Água');
  });
});
