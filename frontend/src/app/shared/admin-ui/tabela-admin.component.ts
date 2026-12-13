import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Tabela padrão do admin: cabeçalho vinho fixo no topo, linhas com divisória
 * e rolagem interna. Ocupa a área toda disponível da tela.
 *
 * Uso: <app-tabela-admin [colunas]="..."> <tr>...</tr> </app-tabela-admin>
 * Para uma versão em lista no celular, passe um elemento com o atributo
 * cartao-mobile e ative [listaMobile] (a tabela some abaixo de 768px).
 */
@Component({
  selector: 'app-tabela-admin',
  template: `
    <div class="cartao" [class.com-lista]="listaMobile()">
      <div class="rolagem">
        <table>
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
    thead th {
      position: sticky;
      top: 0;
      z-index: 2;
      padding: 20px 8px;
      background: #7a1b22;
      color: #fff;
      font-size: 13px;
      font-weight: 600;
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
      border-bottom: 1px solid #efe9df;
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
  readonly listaMobile = input(false);
}
