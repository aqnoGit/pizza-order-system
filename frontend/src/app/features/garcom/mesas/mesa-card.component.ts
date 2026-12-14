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
  readonly selecionar = output<Mesa>();
  readonly alternarAtiva = output<Mesa>();

  protected readonly livre = computed(() => this.mesa().status === 'LIVRE');
  protected readonly numeroFormatado = computed(() => String(this.mesa().numero).padStart(2, '0'));
  protected readonly semPedidos = computed(() => !this.livre() && !(this.mesa().valorComanda ?? 0));

  protected escolher(): void {
    if (this.desabilitada()) {
      return;
    }
    this.selecionar.emit(this.mesa());
  }
}
