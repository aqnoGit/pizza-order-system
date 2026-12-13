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
      <app-campo-tempo rotulo="Tempo de entrega" [minutos]="atuais.entregaMin" (alterado)="salvar({ entregaMin: $event })" />
      <app-campo-tempo rotulo="Tempo de retirada" [minutos]="atuais.retiradaMin" (alterado)="salvar({ retiradaMin: $event })" />
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 20px;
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
