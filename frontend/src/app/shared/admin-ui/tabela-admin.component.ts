import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Tabela padrão do admin: cabeçalho vinho fixo no topo, linhas com divisória
 * e rolagem interna. Ocupa a área toda disponível da tela.
 *
 * Uso: <app-tabela-admin [colunas]="..."> <tr>...</tr> </app-tabela-admin>
 * Passe [larguras] (ex.: ['50%', '20%', ...]) para fixar a proporção das colunas:
 * assim elas não mudam de lugar ao trocar de página conforme o conteúdo.
 * Para uma versão em lista no celular, passe um elemento com o atributo
 * cartao-mobile e ative [listaMobile] (a tabela some abaixo de 768px).
 */
@Component({
  selector: 'app-tabela-admin',
  template: `
    <div class="cartao" [class.com-lista]="listaMobile()">
      <div class="rolagem">
        <table [class.fixa]="larguras().length > 0">
          @if (larguras().length) {
            <colgroup>
              @for (largura of larguras(); track $index) {
                <col [style.width]="largura" />
              }
            </colgroup>
          }
          <thead>
            <tr>
              @for (coluna of colunas(); track coluna) {
                <th>{{ coluna }}</th>
              }
            </tr>
          </thead>
          <tbody>
            <ng-content />
          </tbody>
        </table>
      </div>
      <ng-content select="[cartao-mobile]" />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      min-height: 0;
    }
    .cartao {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      border-radius: 12px;
      background: #fff;
    }
    .rolagem {
      flex: 1;
      min-height: 0;
      overflow: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 16px;
    }
    table.fixa {
      table-layout: fixed;
    }
    thead th {
      position: sticky;
      top: 0;
      z-index: 2;
      padding: 14px 8px;
      background: var(--areia, #ede5da);
      color: var(--vinho, #5c1616);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.06em;
      box-shadow: none;
      text-align: left;
      text-transform: uppercase;
    }
    thead th:first-child {
      padding-left: 28px;
    }
    thead th:last-child {
      padding-right: 28px;
    }
    :host ::ng-deep tbody td {
      padding: 18px 8px;
      border-bottom: 1px solid var(--areia, #ede5da);
    }
    :host ::ng-deep tbody td:first-child {
      padding-left: 28px;
    }
    :host ::ng-deep tbody td:last-child {
      padding-right: 28px;
    }
    :host ::ng-deep .vazio {
      padding: 32px 8px;
      text-align: center;
      color: #8a8a8a;
    }
    /* Tabela sem linhas: a mensagem fica no meio da área toda. */
    :host ::ng-deep table:has(td.vazio) {
      height: 100%;
    }
    :host ::ng-deep tr:has(> td.vazio) {
      height: 100%;
    }
    :host ::ng-deep td.vazio {
      vertical-align: middle;
      border-bottom: none;
    }
    :host ::ng-deep table:has(td.vazio) tr.linha-vazia {
      display: none;
    }
    @media (max-width: 767px) {
      table {
        min-width: 640px;
      }
      /* No celular algumas colunas somem: volta ao layout automático. */
      table.fixa {
        table-layout: auto;
      }
      table.fixa col {
        width: auto !important;
      }
      .com-lista .rolagem {
        display: none;
      }
      thead th:first-child,
      :host ::ng-deep tbody td:first-child {
        padding-left: 16px;
      }
      thead th:last-child,
      :host ::ng-deep tbody td:last-child {
        padding-right: 16px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabelaAdminComponent {
  readonly colunas = input.required<string[]>();
  /** Largura de cada coluna, na mesma ordem de `colunas`. Vazio = automático. */
  readonly larguras = input<string[]>([]);
  readonly listaMobile = input(false);
}
