import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-barra-acao',
  template: `
    <div class="barra" [class.clara]="clara()">
      <ng-content select="[antesDoBotao]" />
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
      bottom: var(--altura-abas, 0px);
      z-index: 10;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 12px;
      box-sizing: border-box;
      padding: 12px 16px;
      background: var(--cor-marca, #5c1616);
      /* Sombra suave para cima, separando a barra fixa do conteúdo que rola por baixo. */
      box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.08);
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      flex: 1;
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
      /* Anula o gap da barra, para o conteúdo encostar na margem direita. */
      margin-left: -12px;
    }
    button.discreto {
      flex: none;
      width: auto;
      min-height: 36px;
      padding: 0 16px;
      border: 1px solid rgba(255, 255, 255, 0.5);
      border-radius: 10px;
      font-size: 14px;
      font-weight: 500;
    }
    .barra.clara {
      background: #fff;
    }
    .barra.clara button:not(.discreto) {
      min-height: 48px;
      padding: 0 16px;
      border-radius: 10px;
      background: var(--cor-marca, #5c1616);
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
  readonly clara = input(false);
  readonly acionar = output<void>();
}
