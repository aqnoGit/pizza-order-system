import { dataDoServidor, tempoDecorrido, descreverDuracao, formatarHoraDigitada, formatarHoraMinuto, lerHoraMinuto } from './data';

describe('tempoDecorrido', () => {
  const inicio = '2026-01-01T10:00:00.123456';
  const depoisDe = (minutos: number) => dataDoServidor(inicio).getTime() + minutos * 60000;

  it('deve escrever minutos, horas e dias', () => {
    expect(tempoDecorrido(inicio, depoisDe(0))?.texto).toBe('agora');
    expect(tempoDecorrido(inicio, depoisDe(12))?.texto).toBe('há 12 min');
    expect(tempoDecorrido(inicio, depoisDe(125))?.texto).toBe('há 2 h');
    expect(tempoDecorrido(inicio, depoisDe(60 * 24))?.texto).toBe('há 1 dia');
  });

  it('deve ler a data do servidor em UTC e ignorar data inválida', () => {
    expect(dataDoServidor(inicio).toISOString()).toBe('2026-01-01T10:00:00.123Z');
    expect(tempoDecorrido('ontem', 0)).toBeNull();
  });
});

describe('hora e minuto', () => {
  it('deve formatar enquanto digita, da direita para a esquerda', () => {
    expect(formatarHoraDigitada('4')).toBe('00:04');
    expect(formatarHoraDigitada('00:045')).toBe('00:45');
    expect(formatarHoraDigitada('00:130')).toBe('01:30');
    expect(formatarHoraDigitada('')).toBe('');
  });

  it('deve converter entre minutos e hora', () => {
    expect(formatarHoraMinuto(90)).toBe('01:30');
    expect(lerHoraMinuto('01:30')).toBe(90);
    expect(lerHoraMinuto('00:90')).toBe(90);
    expect(lerHoraMinuto('')).toBe(0);
  });
});

describe('descreverDuracao', () => {
  it('deve mostrar o tempo em horas e minutos', () => {
    expect(descreverDuracao(45)).toBe('45 min');
    expect(descreverDuracao(60)).toBe('1 h');
    expect(descreverDuracao(75)).toBe('1 h 15 min');
  });
});
