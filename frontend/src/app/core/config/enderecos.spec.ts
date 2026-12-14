import { areaDoEndereco } from './enderecos';

describe('areaDoEndereco', () => {
  it('separa o endereco do cliente, o da equipe e o de desenvolvimento', () => {
    expect(areaDoEndereco('pedepizza.app')).toBe('cliente');
    expect(areaDoEndereco('www.pedepizza.app')).toBe('cliente');
    expect(areaDoEndereco('ipconfig.gestor.pedepizza.app')).toBe('equipe');
    expect(areaDoEndereco('localhost')).toBe('ambas');
  });
});
