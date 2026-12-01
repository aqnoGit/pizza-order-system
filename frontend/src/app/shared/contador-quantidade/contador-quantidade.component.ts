import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMinus, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';

@Component({
  selector: 'app-contador-quantidade',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideMinus, lucidePlus, lucideTrash2 })],
  template: `
    @if (mostraLixeira()) {
      <button type="button" aria-label="Remover" (click)="remover.emit()">
        <ng-icon name="lucideTrash2" />
      </button>
    } @else {
      <button type="button" aria-label="Diminuir quantidade" [disabled]="quantidade() <= minimo()" (click)="quantidade.set(quantidade() - 1)">
        <ng-icon name="lucideMinus" />
      </button>
    }
    <span>{{ quantidade() }}</span>
    <button type="button" aria-label="Aumentar quantidade" (click)="quantidade.set(quantidade() + 1)">
      <ng-icon name="lucidePlus" />
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 48px;
      color: #2a2a2a;
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: none;
      background: none;
      color: var(--cor-marca, #a13337);
      font-size: 18px;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    span {
      min-width: 18px;
      text-align: center;
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContadorQuantidadeComponent {
  readonly quantidade = model(1);
  readonly minimo = input(1);
  readonly lixeiraNoMinimo = input(false);
  readonly remover = output<void>();

  protected readonly mostraLixeira = computed(() => this.lixeiraNoMinimo() && this.quantidade() <= this.minimo());
}
