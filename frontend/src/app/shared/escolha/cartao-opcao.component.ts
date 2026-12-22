import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

/**
 * Uma opção de escolha única (entrega/retirada, forma de pagamento): borda cinza e, escolhida,
 * fundo vinho com texto branco. "compacta" é o botão curto com ícone e nome no centro; a normal
 * tem o nome, um detalhe embaixo e um valor na direita. Os ícones vêm do provideIcons de quem usa.
 */
@Component({
  selector: 'app-cartao-opcao',
  imports: [NgIcon],
  template: `
    <button
      type="button"
      role="radio"
      [class.ativa]="ativa()"
      [class.compacta]="compacta()"
      [attr.aria-checked]="ativa()"
      (click)="escolher.emit()"
    >
      @if (icone(); as nome) {
        <ng-icon [name]="nome" aria-hidden="true" />
      }
      @if (compacta()) {
        {{ titulo() }}
      } @else {
        <span class="texto">
          <strong>{{ titulo() }}</strong>
          @if (detalhe(); as texto) {
            <small>{{ texto }}</small>
          }
        </span>
        @if (valor(); as texto) {
          <span class="valor">{{ texto }}</span>
        }
      }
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
    }
    button.compacta {
      justify-content: center;
      gap: 7px;
      height: 44px;
      padding: 0 8px;
      color: #6b6b6b;
    }
    button.ativa {
      border-color: var(--cor-marca, #5c1616);
      background: var(--cor-marca, #5c1616);
      color: #fff;
    }
    ng-icon {
      flex: none;
      font-size: 20px;
    }
    .compacta ng-icon {
      font-size: 17px;
    }
    .texto {
      display: grid;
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
    .ativa small {
      color: rgba(255, 255, 255, 0.8);
    }
    .valor {
      margin-left: auto;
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
  readonly compacta = input(false);
  readonly escolher = output<void>();
}
