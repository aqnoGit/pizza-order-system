import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Duas opções lado a lado (Sim/Não, Média/Grande); o fundo branco desliza até a escolhida. */
@Component({
  selector: 'app-chave-deslizante',
  template: `
    <div class="trilho" role="radiogroup" [attr.aria-label]="rotulo()" [class.segunda]="escolhida() === 1" [class.vazia]="escolhida() === null">
      @for (opcao of opcoes(); track $index) {
        <button type="button" role="radio" [class.ativa]="escolhida() === $index" [attr.aria-checked]="escolhida() === $index" (click)="escolher.emit($index)">
          {{ opcao }}
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .trilho {
      position: relative;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      padding: 4px;
      border-radius: 12px;
      background: #f5f0e8;
    }
    .trilho::before {
      content: '';
      position: absolute;
      top: 4px;
      bottom: 4px;
      left: 4px;
      width: calc(50% - 4px);
      border-radius: 9px;
      background: #fff;
      box-shadow: 0 1px 5px rgba(0, 0, 0, 0.14);
      transition: transform 0.28s cubic-bezier(0.22, 0.8, 0.26, 1), opacity 0.2s ease;
    }
    .trilho.segunda::before {
      transform: translateX(100%);
    }
    .trilho.vazia::before {
      opacity: 0;
    }
    button {
      position: relative;
      height: 44px;
      padding: 0 8px;
      border: 0;
      border-radius: 9px;
      background: transparent;
      font: inherit;
      font-size: 15px;
      color: #6b6b6b;
      cursor: pointer;
    }
    button.ativa {
      font-weight: 700;
      color: var(--cor-marca, #5c1616);
    }
    @media (prefers-reduced-motion: reduce) {
      .trilho::before {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChaveDeslizanteComponent {
  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<readonly [string, string]>();
  /** Posição da opção escolhida; null enquanto nada foi escolhido. */
  readonly escolhida = input<number | null>(null);
  readonly escolher = output<number>();
}
