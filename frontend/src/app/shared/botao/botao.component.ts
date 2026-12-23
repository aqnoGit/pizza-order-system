import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TresPontosComponent } from '../tres-pontos/tres-pontos.component';

/**
 * Botão do delivery. "principal": vinho com texto branco; "texto": só o texto em vinho.
 * "pequeno" é a pílula das listas (ex.: Resgatar); "larga" ocupa a linha toda.
 * "carregando" troca o texto pelos três pontinhos e segura novos toques.
 */
@Component({
  selector: 'app-botao',
  imports: [TresPontosComponent],
  host: { '[class.larga]': 'larga()' },
  template: `
    <button
      [type]="tipo()"
      [class.texto]="variante() === 'texto'"
      [class.pequeno]="tamanho() === 'pequeno'"
      [class.carregando]="carregando()"
      [disabled]="desabilitado() || carregando()"
      (click)="acionar.emit()"
    >
      @if (carregando()) {
        <app-tres-pontos />
      } @else {
        <ng-content />
      }
    </button>
  `,
  styles: `
    :host {
      display: inline-block;
    }
    :host(.larga) {
      display: block;
    }
    button {
      width: 100%;
      min-height: 48px;
      padding: 0 28px;
      border: 0;
      border-radius: 10px;
      background: var(--cor-marca, #5c1616);
      color: #fff;
      font: inherit;
      font-size: 16px;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
    }
    button:hover:not(:disabled) {
      background: #5a1717;
    }
    button:disabled {
      background: #e2e2e2;
      color: #9a9a9a;
      cursor: default;
    }
    button.carregando:disabled {
      background: var(--cor-marca, #5c1616);
      color: #fff;
    }
    button.texto {
      background: none;
      color: var(--cor-marca, #5c1616);
      font-size: 15px;
      font-weight: 600;
    }
    button.texto:hover:not(:disabled) {
      background: none;
      text-decoration: underline;
    }
    button.pequeno {
      min-height: 0;
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 500;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotaoComponent {
  /** "submit" dentro de um formulário: envia com o toque ou com o Enter do teclado. */
  readonly tipo = input<'button' | 'submit'>('button');
  readonly variante = input<'principal' | 'texto'>('principal');
  readonly tamanho = input<'normal' | 'pequeno'>('normal');
  readonly larga = input(false);
  readonly desabilitado = input(false);
  readonly carregando = input(false);
  readonly acionar = output<void>();
}
