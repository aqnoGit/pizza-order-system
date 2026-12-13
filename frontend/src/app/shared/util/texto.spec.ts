import { formatarTelefone, formatarValorDigitado, iniciais, lerValorEmReais, nomeDoItem } from './texto';

describe('iniciais', () => {
  it('deve pegar a primeira letra dos dois primeiros nomes', () => {
    expect(iniciais('maria clara souza')).toBe('MC');
  });

  it('deve ignorar espaços sobrando', () => {
    expect(iniciais('  João   Pedro ')).toBe('JP');
  });
});

describe('lerValorEmReais', () => {
  it('deve entender o jeito brasileiro de escrever valores', () => {
    expect(lerValorEmReais('100')).toBe(100);
    expect(lerValorEmReais('R$ 100,50')).toBe(100.5);
    expect(lerValorEmReais('1.200,00')).toBe(1200);
    expect(lerValorEmReais('1.200')).toBe(1200);
    expect(lerValorEmReais('100.50')).toBe(100.5);
  });

  it('deve devolver nulo quando não há valor', () => {
    expect(lerValorEmReais('')).toBeNull();
    expect(lerValorEmReais('abc')).toBeNull();
  });
});

describe('formatarValorDigitado', () => {
  it('deve preencher os centavos da direita para a esquerda', () => {
    expect(formatarValorDigitado('5')).toBe('0,05');
    expect(formatarValorDigitado('0,050')).toBe('0,50');
    expect(formatarValorDigitado('10000')).toBe('100,00');
    expect(formatarValorDigitado('120000')).toBe('1.200,00');
  });

  it('deve ficar vazio sem números', () => {
    expect(formatarValorDigitado('0,0')).toBe('');
    expect(formatarValorDigitado('abc')).toBe('');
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

describe('nomeDoItem', () => {
  it('coloca "Calzone" antes do sabor do calzone', () => {
    expect(nomeDoItem('Calpira', 'Calzone')).toBe('Calzone Calpira');
  });

  it('nao repete quando o nome ja comeca com Calzone', () => {
    expect(nomeDoItem('Calzone de Frango', 'Calzone')).toBe('Calzone de Frango');
  });

  it('mantem o nome dos outros itens', () => {
    expect(nomeDoItem('Água Mineral', 'Bebidas')).toBe('Água Mineral');
    expect(nomeDoItem('Coca-Cola', null)).toBe('Coca-Cola');
  });
});
