import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { BolinhaComponent } from './bolinha.component';

/**
 * Uma opção de escolha única (entrega/retirada, forma de pagamento): nome, um detalhe embaixo, um valor
 * na direita e a bolinha que marca a escolhida. Os ícones vêm do provideIcons de quem usa.
 */
@Component({
  selector: 'app-cartao-opcao',
  imports: [BolinhaComponent, NgIcon],
  template: `
    <button
      type="button"
      role="radio"
      [class.ativa]="ativa()"
      [attr.aria-checked]="ativa()"
      (click)="escolher.emit()"
    >
      @if (icone(); as nome) {
        <ng-icon [name]="nome" aria-hidden="true" />
      }
      <span class="texto">
        <strong>{{ titulo() }}</strong>
        @if (detalhe(); as texto) {
          <small>{{ texto }}</small>
        }
      </span>
      @if (valor(); as texto) {
        <span class="valor">{{ texto }}</span>
      }
      <app-bolinha [marcada]="ativa()" />
    </button>
  `,
  styles: `
    :host {
      display: block;
    }
    button {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 12px 14px;
      border: 1px solid #e5e5e5;
      border-radius: 12px;
      background: #fff;
      font: inherit;
      text-align: left;
      color: #2a2a2a;
      cursor: pointer;
      transition: background-color 0.18s ease, border-color 0.18s ease, scale 0.12s ease;
    }
    /* Mesmo padrão dos cards de tamanho da pizza: borda vinho, fundo vinho bem claro e nome em vinho. */
    button:hover:not(.ativa) {
      border-color: #d0d0d0;
    }
    button:active {
      scale: 0.98;
    }
    button:focus-visible {
      outline: 2px solid var(--cor-marca, #5c1616);
      outline-offset: 2px;
    }
    button.ativa {
      border-color: var(--cor-marca, #5c1616);
      background: #faf3f3;
    }
    .ativa strong {
      color: var(--cor-marca, #5c1616);
    }
    .ativa ng-icon {
      color: var(--cor-marca, #5c1616);
    }
    ng-icon {
      flex: none;
      font-size: 20px;
      transition: color 0.2s ease;
    }
    .texto {
      display: grid;
      flex: 1;
      gap: 2px;
      min-width: 0;
    }
    strong {
      font-family: var(--fonte-titulo, serif);
      font-size: 17px;
      font-weight: 500;
      line-height: 1.3;
      transition: color 0.18s ease;
    }
    small {
      font-size: 12px;
      line-height: 1.3;
      color: #6b6b6b;
    }
    .valor {
      font-size: 15px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    @media (prefers-reduced-motion: reduce) {
      button {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartaoOpcaoComponent {
  readonly titulo = input.required<string>();
  readonly icone = input<string | null>(null);
  readonly detalhe = input<string | null>(null);
  readonly valor = input<string | null>(null);
  readonly ativa = input(false);
  readonly escolher = output<void>();
}
