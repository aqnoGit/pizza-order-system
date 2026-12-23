import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { trocandoDeTela } from '../../core/config/transicao-telas';

/**
 * Barra fixa no pé da tela, branca com sombra. Com "valor", ele fica à esquerda (e o "detalhe" em cima)
 * e o botão à direita; sem "valor", o botão ocupa a linha toda.
 */
@Component({
  selector: 'app-barra-acao',
  template: `
    <div class="barra" [class.sobe]="sobe">
      <div class="linha">
        <ng-content select="[antesDoBotao]" />
        @if (valor(); as texto) {
          <span class="resumo">
            <small>{{ detalhe() }}</small>
            <strong>{{ texto }}</strong>
          </span>
        }
        <button type="button" [class.ao-lado]="valor()" [disabled]="desabilitado()" (click)="acionar.emit()">
          <ng-content />
        </button>
      </div>
    </div>
  `,
  styles: `
    .barra {
      position: fixed;
      left: 0;
      right: 0;
      bottom: var(--altura-abas, 0px);
      z-index: 10;
      box-sizing: border-box;
      /* A folga de baixo afasta o botão dos cantos arredondados da tela do celular. */
      padding: 12px 16px calc(12px + var(--folga-barra, max(20px, env(safe-area-inset-bottom))));
      background: #fff;
      box-shadow: 0 -6px 20px rgba(0, 0, 0, 0.08);
      /* A sombra só aparece para cima, sem escurecer o menu que fica logo abaixo. */
      clip-path: inset(-32px 0 0 0);
    }
    .barra.sobe {
      animation: subir 0.32s cubic-bezier(0.22, 0.8, 0.26, 1);
    }
    @keyframes subir {
      from {
        transform: translateY(100%);
      }
    }
    .linha {
      display: flex;
      align-items: center;
      gap: 12px;
      max-width: 560px;
      margin: 0 auto;
    }
    .resumo {
      display: grid;
      flex: 1;
      min-width: 0;
      white-space: nowrap;
    }
    .resumo small {
      font-size: 13px;
      color: #6e6862;
    }
    .resumo strong {
      font-size: 18px;
      color: #1f1f1f;
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      flex: 1;
      min-height: 48px;
      padding: 0 16px;
      border: 0;
      border-radius: 12px;
      background: var(--cor-marca, #5c1616);
      color: #fff;
      font: inherit;
      font-size: 16px;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
      transition: scale 0.15s ease, background-color 0.2s ease, color 0.2s ease;
    }
    button.ao-lado {
      flex: none;
      min-width: 160px;
      padding: 0 24px;
    }
    button:active:not(:disabled) {
      scale: 0.97;
    }
    button:disabled {
      background: #ece8e3;
      color: #7d7772;
      cursor: default;
    }
    button ::ng-deep ng-icon {
      font-size: 20px;
    }
    @media (prefers-reduced-motion: reduce) {
      .barra.sobe {
        animation: none;
      }
      button {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraAcaoComponent {
  protected readonly sobe = !trocandoDeTela();
  readonly desabilitado = input(false);
  readonly detalhe = input<string | null>(null);
  readonly valor = input<string | null>(null);
  readonly acionar = output<void>();
}
