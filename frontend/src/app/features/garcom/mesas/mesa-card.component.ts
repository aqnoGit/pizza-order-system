import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ToggleComponent } from '../../../shared/admin-ui/toggle.component';
import { Mesa } from './mesa';

@Component({
  selector: 'app-mesa-card',
  imports: [CurrencyPipe, ToggleComponent],
  templateUrl: './mesa-card.component.html',
  styleUrl: './mesa-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MesaCardComponent {
  readonly mesa = input.required<Mesa>();
  readonly desabilitada = input(false);
  readonly admin = input(false);
  /** Hora atual (ms), atualizada pelo mapa para o tempo decorrido andar sozinho. */
  readonly agora = input(Date.now());
  readonly selecionar = output<Mesa>();
  readonly alternarAtiva = output<Mesa>();

  protected readonly livre = computed(() => this.mesa().status === 'LIVRE');
  protected readonly numeroFormatado = computed(() => String(this.mesa().numero).padStart(2, '0'));
  protected readonly semPedidos = computed(() => !this.livre() && !(this.mesa().valorComanda ?? 0));

  /** Tempo desde a abertura da comanda: "32 min", "1h05", "2 dias". */
  protected readonly tempoAberta = computed(() => {
    const aberta = this.mesa().comandaAbertaEm;
    if (this.livre() || !aberta) {
      return null;
    }
    const inicio = new Date(aberta.replace(/(\.\d{3})\d+/, '$1') + 'Z').getTime();
    const minutos = Math.max(0, Math.floor((this.agora() - inicio) / 60000));
    if (minutos < 60) {
      return `${minutos} min`;
    }
    if (minutos < 24 * 60) {
      return `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`;
    }
    // Mesa esquecida aberta: mostra em dias para não virar "330h".
    const dias = Math.floor(minutos / (24 * 60));
    return dias === 1 ? '1 dia' : `${dias} dias`;
  });

  protected escolher(): void {
    if (this.desabilitada()) {
      return;
    }
    this.selecionar.emit(this.mesa());
  }
}
