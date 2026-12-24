import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';

const MINUTO_MS = 60000;
/** Tempo de preparo antes de o pedido ficar atrasado. */
export const LIMITE_PREPARO_MS = 5 * MINUTO_MS;

/**
 * O tempo de um pedido na cozinha. Só este pedacinho se atualiza a cada segundo, e não a tela
 * inteira: em computador antigo, redesenhar todos os cartões toda hora deixa tudo lento.
 * - modo "cronometro": contagem regressiva do preparo (05:00 até 00:00, depois +00:01...);
 * - modo "desde": há quanto tempo o pedido chegou ("agora", "há 3 min").
 */
@Component({
  selector: 'span[appTempoPedido]',
  template: `{{ texto() }}`,
  host: { '[class.atrasado]': 'atrasado()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TempoPedidoComponent {
  readonly momento = input.required<number | null>();
  readonly modo = input<'cronometro' | 'desde'>('desde');

  private readonly agora = signal(Date.now());

  constructor() {
    const id = setInterval(() => this.agora.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  private readonly decorrido = computed(() => {
    const momento = this.momento();
    return momento === null ? 0 : Math.max(0, this.agora() - momento);
  });

  protected readonly atrasado = computed(() => this.modo() === 'cronometro' && this.decorrido() > LIMITE_PREPARO_MS);

  protected readonly texto = computed(() => {
    if (this.modo() === 'desde') {
      const minutos = Math.floor(this.decorrido() / MINUTO_MS);
      return minutos < 1 ? 'agora' : `há ${minutos} min`;
    }
    const restante = LIMITE_PREPARO_MS - this.decorrido();
    return restante >= 0 ? formatarTempo(restante) : `+${formatarTempo(-restante)}`;
  });
}

function formatarTempo(milissegundos: number): string {
  const minutos = Math.floor(milissegundos / MINUTO_MS);
  const segundos = Math.floor((milissegundos % MINUTO_MS) / 1000);
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
}
