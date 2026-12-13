import { tempoDecorrido } from '../../shared/util/data';
import { PagamentoPendente } from './entregas.service';

export const ESPERA_MAXIMA_MIN = 5;

export function pagamentoAtrasado(pagamento: PagamentoPendente, agora: number): boolean {
  return (tempoDecorrido(pagamento.pedido.criadoEm, agora)?.minutos ?? 0) >= ESPERA_MAXIMA_MIN;
}

export class AvisosPagamento {
  private conhecidos: Set<string> | null = null;
  private readonly cobrados = new Set<string>();

  avaliar(aguardando: PagamentoPendente[], agora: number): { novos: PagamentoPendente[]; atrasados: PagamentoPendente[] } {
    const primeiraVez = this.conhecidos === null;
    const conhecidos = this.conhecidos ?? new Set(aguardando.map((item) => item.pedido.id));
    const novos = aguardando.filter((item) => !conhecidos.has(item.pedido.id));
    const atrasados = aguardando.filter((item) => pagamentoAtrasado(item, agora) && !this.cobrados.has(item.pedido.id));
    novos.forEach((item) => conhecidos.add(item.pedido.id));
    atrasados.forEach((item) => this.cobrados.add(item.pedido.id));
    this.conhecidos = conhecidos;
    return { novos, atrasados: primeiraVez ? [] : atrasados };
  }
}
