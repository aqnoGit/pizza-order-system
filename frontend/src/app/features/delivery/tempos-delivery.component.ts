import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';
import { TemposDelivery } from '../entrega/dados';
import { CampoTempoComponent } from './campo-tempo.component';
import { EntregasService } from './entregas.service';

@Component({
  selector: 'app-tempos-delivery',
  imports: [CampoTempoComponent],
  template: `
    @if (tempos(); as atuais) {
      <app-campo-tempo rotulo="Entrega" icone="lucideBike" [minutos]="atuais.entregaMin" (alterado)="salvar({ entregaMin: $event })" />
      <app-campo-tempo rotulo="Retirada" icone="lucideStore" [minutos]="atuais.retiradaMin" (alterado)="salvar({ retiradaMin: $event })" />
    }
  `,
  styles: `
    /* Sem caixa em volta: os dois tempos soltos, separados por um traço vertical sutil. */
    :host {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
    }
    :host:empty {
      display: none;
    }
    app-campo-tempo + app-campo-tempo {
      padding-left: 16px;
      border-left: 1px solid #e5ddd3;
    }
    @media (max-width: 767px) {
      app-campo-tempo + app-campo-tempo {
        padding-left: 0;
        border-left: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemposDeliveryComponent {
  private readonly servico = inject(EntregasService);
  private readonly snackbar = inject(SnackbarService);
  private readonly recurso = rxResource({ stream: () => this.servico.buscarTempos() });
  /** Valor exibido; o salvar troca na hora e volta ao anterior se der erro. */
  protected readonly tempos = this.recurso.value;

  constructor() {
    effect(() => {
      if (this.recurso.error()) {
        this.snackbar.mostrar('Não foi possível carregar o tempo médio.');
      }
    });
  }

  protected salvar(mudanca: Partial<TemposDelivery>): void {
    const anteriores = this.tempos();
    if (!anteriores) {
      return;
    }
    const novos = { ...anteriores, ...mudanca };
    this.tempos.set(novos);
    this.servico.salvarTempos(novos).subscribe({
      next: () => this.snackbar.mostrar('Tempo médio atualizado.'),
      error: () => {
        this.tempos.set(anteriores);
        this.snackbar.mostrar('Não foi possível salvar o tempo médio. Tente de novo.');
      },
    });
  }
}
