import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Botão do delivery. "principal": vinho com texto branco; "texto": só o texto em vinho;
 * "claro": branco com texto vinho, para usar sobre fundo vinho.
 * "pequeno" é a pílula das listas (ex.: Resgatar); "larga" ocupa a linha toda.
 */
@Component({
  selector: 'app-botao',
  host: { '[class.larga]': 'larga()' },
  template: `
    <button
      type="button"
      [class.texto]="variante() === 'texto'"
      [class.claro]="variante() === 'claro'"
      [class.pequeno]="tamanho() === 'pequeno'"
      [disabled]="desabilitado()"
      (click)="acionar.emit()"
    >
      <ng-content />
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
    button.claro {
      background: #fff;
      color: var(--cor-marca, #5c1616);
    }
    button.claro:hover:not(:disabled) {
      background: var(--creme, #f6f1ea);
    }
    button.claro:disabled {
      background: rgba(255, 255, 255, 0.2);
      color: rgba(255, 255, 255, 0.7);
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
  readonly variante = input<'principal' | 'texto' | 'claro'>('principal');
  readonly tamanho = input<'normal' | 'pequeno'>('normal');
  readonly larga = input(false);
  readonly desabilitado = input(false);
  readonly acionar = output<void>();
}
