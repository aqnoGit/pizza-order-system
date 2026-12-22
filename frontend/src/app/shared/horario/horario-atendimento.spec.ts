import { descreverHorarios, horaCurta, proximaAbertura } from './horario-atendimento';

const dia = (numero: number, abreAs = '18:00', fechaAs = '23:00') => ({ dia: numero, abreAs, fechaAs });

describe('horario-atendimento', () => {
  it('junta dias seguidos com o mesmo horário', () => {
    expect(descreverHorarios([dia(2), dia(3), dia(4), dia(5, '18:00', '00:30'), dia(6, '18:00', '00:30')])).toBe(
      'Ter a Qui, das 18h às 23h · Sex e Sáb, das 18h às 0h30',
    );
  });

  it('dias soltos e todos os dias', () => {
    expect(descreverHorarios([dia(7), dia(1)])).toBe('Seg e Dom, das 18h às 23h');
    expect(descreverHorarios([1, 2, 3, 4, 5, 6, 7].map((numero) => dia(numero)))).toBe('Todos os dias, das 18h às 23h');
    expect(descreverHorarios([])).toBe('');
  });

  it('junta também dias soltos com o mesmo horário', () => {
    expect(descreverHorarios([dia(1), dia(4), dia(6, '18:30'), dia(7)])).toBe(
      'Seg, Qui e Dom, das 18h às 23h · Sáb, das 18h30 às 23h',
    );
    expect(descreverHorarios([dia(2), dia(3), dia(4), dia(6)])).toBe('Ter a Qui e Sáb, das 18h às 23h');
  });

  it('escreve a hora curta', () => {
    expect(horaCurta('18:00')).toBe('18h');
    expect(horaCurta('23:30')).toBe('23h30');
    expect(horaCurta('09:00')).toBe('9h');
  });

  it('mostra só a próxima abertura', () => {
    const sabadoEDomingo = [dia(6), dia(7)];
    // 2026-12-17 é quinta-feira.
    expect(proximaAbertura(sabadoEDomingo, new Date(2026, 11, 17, 20, 0))).toBe('Abrimos sábado às 18h');
    expect(proximaAbertura(sabadoEDomingo, new Date(2026, 11, 18, 20, 0))).toBe('Abrimos amanhã às 18h');
    expect(proximaAbertura(sabadoEDomingo, new Date(2026, 11, 19, 15, 0))).toBe('Abrimos hoje às 18h');
    // Domingo depois das 18h: o próximo é o sábado seguinte.
    expect(proximaAbertura(sabadoEDomingo, new Date(2026, 11, 20, 19, 0))).toBe('Abrimos sábado às 18h');
    expect(proximaAbertura([], new Date())).toBe('');
  });
});
