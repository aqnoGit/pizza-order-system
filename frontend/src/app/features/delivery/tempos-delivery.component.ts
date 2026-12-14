import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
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
    /* Um só container para os dois tempos, separados por uma linha vertical sutil. */
    :host {
      display: inline-flex;
      align-items: stretch;
      align-items: center;
      padding: 8px 4px;
      border: 1px solid #e5ddd3;
      border-radius: 12px;
      background: #fff;
    }
    :host:empty {
      display: none;
    }
    app-campo-tempo {
      padding: 0 14px;
    }
    @media (max-width: 767px) {
      :host {
        flex-wrap: wrap;
        row-gap: 8px;
      }
    }
    app-campo-tempo + app-campo-tempo {
      border-left: 1px solid var(--areia, #ede5da);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemposDeliveryComponent implements OnInit {
  private readonly servico = inject(EntregasService);
  private readonly snackbar = inject(SnackbarService);
  protected readonly tempos = signal<TemposDelivery | null>(null);

  ngOnInit(): void {
    this.servico.buscarTempos().subscribe({
      next: (tempos) => this.tempos.set(tempos),
      error: () => this.snackbar.mostrar('Não foi possível carregar o tempo médio.'),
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
