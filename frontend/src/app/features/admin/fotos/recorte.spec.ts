import { areaDaFoto, centralizado, comZoom, limitar } from './recorte';

const medidas = { larguraFoto: 1000, alturaFoto: 2000, larguraMoldura: 400, alturaMoldura: 300 };

describe('recorte da foto', () => {
  it('começa centralizado cobrindo a moldura', () => {
    const e = centralizado(medidas);
    expect(e.x).toBeCloseTo(0);
    areaDaFoto(e, medidas).forEach((valor, i) => expect(valor).toBeCloseTo([0, 625, 1000, 750][i]));
  });

  it('não deixa sobrar espaço vazio ao arrastar', () => {
    const limitado = limitar({ x: 50, y: 100, zoom: 1 }, medidas);
    expect(limitado.x).toBeCloseTo(0);
    expect(limitado.y).toBeCloseTo(0);
    expect(limitar({ x: 0, y: -5000, zoom: 1 }, medidas).y).toBe(-500);
  });

  it('o zoom mantém o centro', () => {
    const e = comZoom(centralizado(medidas), 2, medidas);
    const [x, y, largura, altura] = areaDaFoto(e, medidas);
    expect(largura).toBe(500);
    expect(x + largura / 2).toBeCloseTo(500);
    expect(y + altura / 2).toBeCloseTo(1000);
  });
});
