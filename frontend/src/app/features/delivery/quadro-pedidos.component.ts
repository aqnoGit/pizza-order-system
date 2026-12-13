import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-quadro-pedidos',
  template: `
    <h2>{{ titulo() }}</h2>
    <div class="colunas">
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }
    h2 {
      margin: 0;
      padding: 14px 20px;
      background: #7a1b22;
      color: #fff;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.3;
      text-transform: uppercase;
    }
    .colunas {
      display: grid;
      flex: 1;
      grid-template-rows: minmax(0, 1fr);
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
      min-height: 0;
      padding: 12px 18px;
    }
    @media (max-width: 1100px) {
      :host,
      .colunas {
        flex: none;
        min-height: auto;
      }
      .colunas {
        grid-template-rows: auto;
      }
    }
    @media (max-width: 600px) {
      .colunas {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuadroPedidosComponent {
  readonly titulo = input.required<string>();
}
