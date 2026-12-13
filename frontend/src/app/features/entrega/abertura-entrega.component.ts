import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { FotosVitrineService } from '../../core/vitrine/fotos-vitrine.service';
import { TelaAberturaComponent } from '../../shared/tela-abertura/tela-abertura.component';
import { EntregaService } from './entrega.service';

/** Tempo mínimo na tela: a foto fica pelo menos 5 s, mesmo que o cardápio carregue antes. */
const MINIMO_MS = 5000;
/** Mesmo que a API não responda, a abertura sai depois disso. */
const MAXIMO_MS = 15000;
const SAIDA_MS = 400;

/**
 * Foto de abertura em tela cheia, com a logo, enquanto a API acorda e o cardápio carrega.
 * Usa a cópia guardada no aparelho, então aparece na hora a partir da segunda visita.
 */
@Component({
  selector: 'app-abertura-entrega',
  imports: [TelaAberturaComponent],
  template: `
    @if (visivel()) {
      <app-tela-abertura
        class="abertura"
        [class.saindo]="saindo()"
        [imagem]="guardada!.imagem"
        [logoLargura]="guardada!.logo.largura"
        [logoTopo]="guardada!.logo.topo"
        [carregando]="true"
        (click)="fechar()"
        aria-hidden="true"
      />
    }
  `,
  styles: `
    .abertura { position: fixed; inset: 0; z-index: 100; transition: opacity ${SAIDA_MS}ms ease; }
    .abertura.saindo { opacity: 0; pointer-events: none; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AberturaEntregaComponent {
  private readonly fotos = inject(FotosVitrineService);
  private readonly entrega = inject(EntregaService);

  protected readonly guardada = this.fotos.aberturaGuardada();
  protected readonly visivel = signal(this.guardada !== null);
  protected readonly saindo = signal(false);
  private readonly tempoMinimo = signal(false);

  constructor() {
    if (!this.visivel()) {
      return;
    }
    const timers = [
      setTimeout(() => this.tempoMinimo.set(true), MINIMO_MS),
      setTimeout(() => this.fechar(), MAXIMO_MS),
    ];
    inject(DestroyRef).onDestroy(() => timers.forEach(clearTimeout));
    effect(() => {
      const apiRespondeu = this.fotos.carregadas();
      const cardapioPronto = !this.entrega.carregandoCardapio();
      if (this.tempoMinimo() && apiRespondeu && cardapioPronto) {
        this.fechar();
      }
    });
  }

  protected fechar(): void {
    if (this.saindo()) {
      return;
    }
    this.saindo.set(true);
    setTimeout(() => this.visivel.set(false), SAIDA_MS);
  }
}
