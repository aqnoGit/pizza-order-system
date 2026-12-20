import { Produto } from '../cardapio.service';
import { ehNovo, bebidasImpressas, bordasImpressas, pizzasImpressas, precoImpresso, produtosDoSalao } from './cardapio-impresso';

function produto(nome: string, categoria: Produto['categoria'], preco: number | null, extra: Partial<Produto> = {}): Produto {
  return {
    id: nome,
    nome,
    descricao: '',
    categoria,
    precosPizza: { media: null, grande: null },
    precoUnitario: preco,
    canais: { salao: true, online: true },
    imagemUrl: null,
    disponivel: true,
    ...extra,
  };
}

describe('cardápio impresso', () => {
  it('formata o preço como no impresso', () => {
    expect(precoImpresso(51)).toBe('R$51,00');
    expect(precoImpresso(9.5)).toBe('R$9,50');
  });

  it('leva só o que está disponível no salão', () => {
    const lista = [
      produto('A', 'Bebidas', 3),
      produto('B', 'Bebidas', 3, { disponivel: false }),
      produto('C', 'Bebidas', 3, { canais: { salao: false, online: true } }),
    ];
    expect(produtosDoSalao(lista).map((item) => item.nome)).toEqual(['A']);
  });

  it('ordena as pizzas por nome com os preços M e G', () => {
    const lista = [
      produto('Calabresa', 'Pizza salgada', null, { precosPizza: { media: 49, grande: 55 } }),
      produto('Atum', 'Pizza salgada', null, { precosPizza: { media: 49, grande: 55 } }),
      produto('Brigadeiro', 'Pizza doce', null, { precosPizza: { media: 51, grande: 57 } }),
    ];
    expect(pizzasImpressas(lista, 'Pizza salgada').map((pizza) => pizza.nome)).toEqual(['Atum', 'Calabresa']);
    const comNumero = [...lista, produto('4 Queijos', 'Pizza salgada', null, { precosPizza: { media: 53, grande: 59 } })];
    expect(pizzasImpressas(comNumero, 'Pizza salgada').at(-1)?.nome).toBe('4 Queijos');
    expect(pizzasImpressas(lista, 'Pizza doce')[0]).toMatchObject({ media: 51, grande: 57 });
  });

  it('marca como novo o sabor cadastrado nos últimos 60 dias', () => {
    const agora = new Date('2026-12-20T12:00:00Z');
    expect(ehNovo('2026-12-01T00:00:00Z', agora)).toBe(true);
    expect(ehNovo('2026-09-01T00:00:00Z', agora)).toBe(false);
    expect(ehNovo(null, agora)).toBe(false);
    const lista = [produto('Peito de Peru', 'Pizza salgada', null, { criadoEm: '2026-12-10T00:00:00Z' })];
    expect(pizzasImpressas(lista, 'Pizza salgada', agora)[0].novo).toBe(true);
  });

  it('junta as bordas de mesmo preço numa linha', () => {
    const lista = [
      produto('Romeu e Julieta', 'Bordas Recheadas', 16),
      produto('Cheddar', 'Bordas Recheadas', 14),
      produto('Catupiry Original', 'Bordas Recheadas', 14),
      produto('Chococream', 'Bordas Recheadas', 16),
    ];
    expect(bordasImpressas(lista)).toEqual([
      { nome: 'Catupiry Original ou Cheddar', preco: 14 },
      { nome: 'Chococream ou Romeu e Julieta', preco: 16 },
    ]);
  });

  it('agrupa os tamanhos da mesma bebida e deixa as outras numa linha', () => {
    const lista = [
      produto('Suco de Cupuaçu 1L', 'Bebidas', 24),
      produto('Suco de Cupuaçu 250mL', 'Bebidas', 10),
      produto('Refrigerante 1L', 'Bebidas', 9),
      produto('Água Mineral', 'Bebidas', 3),
    ];
    expect(bebidasImpressas(lista)).toEqual([
      { nome: 'Água Mineral', preco: 3, tamanhos: [] },
      { nome: 'Refrigerante 1L', preco: 9, tamanhos: [] },
      {
        nome: 'Suco de Cupuaçu',
        preco: null,
        tamanhos: [
          { nome: '250mL', preco: 10 },
          { nome: '1L', preco: 24 },
        ],
      },
    ]);
  });
});
