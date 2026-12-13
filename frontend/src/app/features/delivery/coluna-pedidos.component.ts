import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-coluna-pedidos',
  template: `
    <h3>{{ titulo() }} <span>{{ quantidade() }}</span></h3>
    <div class="lista">
      <ng-content />
      @if (quantidade() === 0) {
        <p>{{ textoVazio() }}</p>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }
    h3 {
      margin: 0;
      padding: 2px 2px 8px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      color: #5f574c;
    }
    h3 span {
      margin-left: 4px;
      font-weight: 600;
      color: #8a8175;
    }
    .lista {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 8px;
      min-height: 0;
      padding: 0 2px 4px;
      overflow-y: auto;
    }
    p {
      margin: 0;
      padding: 4px 0;
      font-size: 14px;
      color: #7a7166;
    }
    @media (min-width: 1101px) and (max-width: 1500px) {
      h3 {
        min-height: 42px;
      }
    }
    @media (max-width: 1100px) {
      :host {
        min-height: auto;
      }
      .lista {
        flex: none;
        overflow: visible;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColunaPedidosComponent {
  readonly titulo = input.required<string>();
  readonly quantidade = input(0);
  readonly textoVazio = input('Nenhum pedido no momento.');
}
