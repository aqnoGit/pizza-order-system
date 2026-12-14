import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMinus, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';

/**
 * Contador [ − valor + ] usado em todo o sistema.
 * - capsula: cápsula branca arredondada, botões cinza que ficam vinho no hover (carrinho, tempos, divisão da conta).
 * - O texto do meio pode ser trocado por conteúdo projetado (ex.: "55 min"); sem conteúdo, mostra a quantidade.
 */
@Component({
  selector: 'app-contador-quantidade',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideMinus, lucidePlus, lucideTrash2 })],
  host: { role: 'group', '[class.capsula]': 'capsula()', '[attr.aria-label]': 'rotulo() || null' },
  template: `
    @if (mostraLixeira()) {
      <button type="button" aria-label="Remover" (click)="remover.emit()">
        <ng-icon name="lucideTrash2" />
      </button>
    } @else {
      <button type="button" [attr.aria-label]="rotuloMenos()" [disabled]="quantidade() <= minimo()" (click)="mudar(-passo())">
        <ng-icon name="lucideMinus" />
      </button>
    }
    <span class="valor" aria-live="polite"><ng-content>{{ quantidade() }}</ng-content></span>
    <button type="button" [attr.aria-label]="rotuloMais()" [disabled]="quantidade() >= maximo()" (click)="mudar(passo())">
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
      flex: none;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: none;
      background: none;
      color: var(--cor-marca, #5c1616);
      font-size: 18px;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .valor {
      display: inline-flex;
      align-items: baseline;
      justify-content: center;
      gap: 3px;
      min-width: 18px;
      white-space: nowrap;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      text-align: center;
    }

    /* Cápsula: fina, branca, borda suave; botões redondos cinza que ficam vinho no hover. */
    :host(.capsula) {
      gap: 0;
      height: 32px;
      padding: 0 2px;
      box-sizing: border-box;
      border: 1px solid #e5ddd3;
      border-radius: 999px;
      background: #fff;
    }
    :host(.capsula) button {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      color: #7d7066;
      font-size: 14px;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    :host(.capsula) button:hover:not(:disabled) {
      background: #f6eeec;
      color: var(--vinho, #5c1616);
    }
    :host(.capsula) button:focus-visible {
      outline: 2px solid var(--vinho, #5c1616);
      outline-offset: 1px;
    }
    :host(.capsula) button:disabled {
      opacity: 1;
      color: #d6cdc2;
    }
    :host(.capsula) .valor {
      min-width: 26px;
      padding: 0 4px;
      color: #2c1d18;
      font-size: 14.5px;
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContadorQuantidadeComponent {
  readonly quantidade = model(1);
  readonly minimo = input(1);
  readonly maximo = input(Number.POSITIVE_INFINITY);
  readonly passo = input(1);
  readonly capsula = input(false);
  /** Nome do grupo para leitor de tela (ex.: "Pessoas na divisão"). */
  readonly rotulo = input('');
  readonly rotuloMenos = input('Diminuir quantidade');
  readonly rotuloMais = input('Aumentar quantidade');
  readonly lixeiraNoMinimo = input(false);
  readonly remover = output<void>();

  protected readonly mostraLixeira = computed(() => this.lixeiraNoMinimo() && this.quantidade() <= this.minimo());

  protected mudar(delta: number): void {
    const novo = Math.min(this.maximo(), Math.max(this.minimo(), this.quantidade() + delta));
    if (novo !== this.quantidade()) {
      this.quantidade.set(novo);
    }
  }
}
