import { formatarTelefone, iniciais } from './texto';

describe('iniciais', () => {
  it('deve pegar a primeira letra dos dois primeiros nomes', () => {
    expect(iniciais('maria clara souza')).toBe('MC');
  });

  it('deve ignorar espaços sobrando', () => {
    expect(iniciais('  João   Pedro ')).toBe('JP');
  });
});

describe('formatarTelefone', () => {
  it('deve formatar celular com 11 dígitos', () => {
    expect(formatarTelefone('11999998888')).toBe('(11) 99999-8888');
  });

  it('deve formatar fixo com 10 dígitos', () => {
    expect(formatarTelefone('1133334444')).toBe('(11) 3333-4444');
  });

  it('deve formatar enquanto digita e ignorar o que não é número', () => {
    expect(formatarTelefone('1')).toBe('1');
    expect(formatarTelefone('11a9')).toBe('(11) 9');
    expect(formatarTelefone('119999988887777')).toBe('(11) 99999-8888');
  });
});
