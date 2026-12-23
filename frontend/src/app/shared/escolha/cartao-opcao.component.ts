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
      padding: 14px 16px;
      border: 1px solid #e2e2e2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      text-align: left;
      color: #2a2a2a;
      cursor: pointer;
      transition: border-color 0.2s ease, scale 0.15s ease;
    }
    button.ativa {
      border-color: var(--cor-marca, #5c1616);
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
      font-size: 15px;
      font-weight: 600;
    }
    small {
      font-size: 13px;
      color: #7a7a7a;
    }
    .valor {
      font-size: 15px;
      white-space: nowrap;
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
