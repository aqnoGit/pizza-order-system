import { AvisosPagamento } from './avisos-pagamento';
import { PagamentoPendente } from './entregas.service';

const INICIO = Date.parse('2026-01-01T10:00:00Z');
const depoisDe = (minutos: number) => INICIO + minutos * 60000;
const pagamento = (id: string, criadoEm = '2026-01-01T10:00:00') =>
  ({ pedido: { id, criadoEm }, pago: false }) as PagamentoPendente;
const ids = (lista: PagamentoPendente[]) => lista.map((item) => item.pedido.id);

describe('AvisosPagamento', () => {
  it('não avisa o que já estava na tela ao abrir', () => {
    const avisos = new AvisosPagamento();

    expect(avisos.avaliar([pagamento('a')], depoisDe(10))).toEqual({ novos: [], atrasados: [] });
    expect(avisos.avaliar([pagamento('a')], depoisDe(11))).toEqual({ novos: [], atrasados: [] });
  });

  it('avisa uma vez quando chega um pedido', () => {
    const avisos = new AvisosPagamento();
    avisos.avaliar([], INICIO);

    expect(ids(avisos.avaliar([pagamento('a')], depoisDe(0)).novos)).toEqual(['a']);
    expect(avisos.avaliar([pagamento('a')], depoisDe(1)).novos).toEqual([]);
  });

  it('avisa de novo, uma única vez, quando passa de 5 minutos', () => {
    const avisos = new AvisosPagamento();
    avisos.avaliar([pagamento('a')], INICIO);

    expect(avisos.avaliar([pagamento('a')], depoisDe(4)).atrasados).toEqual([]);
    expect(ids(avisos.avaliar([pagamento('a')], depoisDe(5)).atrasados)).toEqual(['a']);
    expect(avisos.avaliar([pagamento('a')], depoisDe(6)).atrasados).toEqual([]);
  });

  it('não cobra quem pagou antes dos 5 minutos', () => {
    const avisos = new AvisosPagamento();
    avisos.avaliar([pagamento('a')], INICIO);

    expect(avisos.avaliar([], depoisDe(6)).atrasados).toEqual([]);
  });
});
