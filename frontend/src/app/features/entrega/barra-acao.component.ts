import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Botão principal do delivery: faixa vermelha fixa no rodapé da tela, igual em todas as páginas. */
@Component({
  selector: 'app-barra-acao',
  template: `
    <div class="barra">
      @if (semAcao()) {
        <span class="vazio"></span>
      } @else {
        <button
          type="button"
          [class.discreto]="discreto()"
          [disabled]="desabilitado()"
          [attr.aria-label]="rotulo()"
          (click)="acionar.emit()"
        >
          <ng-content />
        </button>
      }
    </div>
  `,
  styles: `
    .barra {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 10;
      display: flex;
      justify-content: center;
      box-sizing: border-box;
      padding: 14px 16px;
      background: var(--cor-marca, #a13337);
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      max-width: 560px;
      min-height: 44px;
      padding: 0;
      border: 0;
      background: transparent;
      color: #fff;
      font: inherit;
      font-size: 16px;
      font-weight: 700;
      cursor: pointer;
    }
    .vazio {
      display: block;
      min-height: 44px;
    }
    button.discreto {
      width: auto;
      min-height: 36px;
      padding: 0 16px;
      border: 1px solid rgba(255, 255, 255, 0.5);
      border-radius: 10px;
      font-size: 14px;
      font-weight: 500;
    }
    button:disabled {
      opacity: 0.6;
      cursor: default;
    }
    button ::ng-deep ng-icon {
      font-size: 20px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraAcaoComponent {
  readonly desabilitado = input(false);
  readonly rotulo = input<string | null>(null);
  readonly discreto = input(false);
  readonly semAcao = input(false);
  readonly acionar = output<void>();
}
