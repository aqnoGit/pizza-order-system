import { chaveParaBytes } from './avisos-push.service';

describe('chaveParaBytes', () => {
  it('converte a chave pública em Base64 URL para bytes', () => {
    const bytes = chaveParaBytes('BAEC_-8');
    expect(Array.from(bytes)).toEqual([4, 1, 2, 255, 239]);
  });
});
