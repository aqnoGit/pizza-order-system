import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';

interface Barra {
  rotulo: string;
  valor: number;
  cor?: string;
}

@Component({
  selector: 'app-relatorios',
  imports: [CabecalhoPaginaComponent, CurrencyPipe],
  template: `
    <app-cabecalho-pagina rotulo="Análise" titulo="Relatórios" subtitulo="Últimos 7 dias" />

    <section class="grade">
      <article class="card grafico-largo">
        <header class="card-cabecalho">
          <h2>Vendas por dia</h2>
          <span class="total">{{ totalVendas() | currency: 'BRL' : 'symbol' : '1.2-2' }}</span>
        </header>
        <div class="colunas">
          @for (b of vendasDia; track b.rotulo) {
            <div class="coluna">
              <span class="valor-coluna">{{ b.valor | currency: 'BRL' : 'symbol' : '1.0-0' }}</span>
              <div class="barra-vertical" [style.height.%]="alturaVendas(b.valor)"></div>
              <span class="rotulo-coluna">{{ b.rotulo }}</span>
            </div>
          } @empty {
            <p class="vazio">Sem vendas no período.</p>
          }
        </div>
      </article>

      <article class="card">
        <header class="card-cabecalho">
          <h2>Formas de pagamento</h2>
        </header>
        <ul class="barras">
          @for (b of pagamentos; track b.rotulo) {
            <li>
              <div class="linha-barra">
                <span>{{ b.rotulo }}</span>
                <strong>{{ b.valor | currency: 'BRL' : 'symbol' : '1.2-2' }}</strong>
              </div>
              <div class="trilho">
                <div class="preenchimento" [style.width.%]="percentual(b.valor, totalPagamentos())" [style.background]="b.cor"></div>
              </div>
            </li>
          } @empty {
            <li class="vazio">Sem pagamentos no período.</li>
          }
        </ul>
      </article>

      <article class="card">
        <header class="card-cabecalho">
          <h2>Produtos mais vendidos</h2>
        </header>
        <ul class="barras">
          @for (b of maisVendidos; track b.rotulo) {
            <li>
              <div class="linha-barra">
                <span>{{ b.rotulo }}</span>
                <strong>{{ b.valor }} un.</strong>
              </div>
              <div class="trilho">
                <div class="preenchimento" [style.width.%]="percentual(b.valor, maiorProduto())"></div>
              </div>
            </li>
          } @empty {
            <li class="vazio">Sem vendas no período.</li>
          }
        </ul>
      </article>
    </section>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      padding: 0 32px 32px;
      color: #2a2a2a;
    }
    .grade {
      display: grid;
      flex: 1;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: auto minmax(0, 1fr);
      gap: 16px;
      min-height: 0;
      padding-top: 16px;
    }
    .grafico-largo {
      grid-column: 1 / -1;
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .card {
      padding: 22px 24px;
      border-radius: 12px;
      background: #fff;
      box-sizing: border-box;
    }
    .card-cabecalho {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 18px;
    }
    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
    }
    .total {
      font-size: 18px;
      font-weight: 700;
      color: #7a1b22;
    }
    .colunas {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 12px;
      align-items: end;
      flex: 1;
      min-height: 200px;
      height: auto;
    }
    .coluna {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      height: 100%;
      gap: 6px;
    }
    .barra-vertical {
      width: 100%;
      max-width: 56px;
      border-radius: 8px 8px 0 0;
      background: #7a1b22;
    }
    .valor-coluna {
      font-size: 14px;
      font-weight: 600;
    }
    .rotulo-coluna {
      font-size: 14px;
      color: #6b6b6b;
    }
    .barras {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .linha-barra {
      display: flex;
      justify-content: space-between;
      font-size: 16px;
      margin-bottom: 6px;
    }
    .trilho {
      height: 14px;
      border-radius: 999px;
      background: #f0ebe2;
      overflow: hidden;
    }
    .preenchimento {
      height: 100%;
      border-radius: 999px;
      background: #7a1b22;
    }
    @media (max-width: 960px) {
      .grade {
        grid-template-columns: 1fr;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RelatoriosComponent {
  /** Os dados dos relatórios vêm do servidor quando a API de relatórios existir; até lá, ficam vazios. */
  protected readonly vendasDia: Barra[] = [];

  protected readonly pagamentos: Barra[] = [];

  protected readonly maisVendidos: Barra[] = [];

  protected readonly totalVendas = computed(() => this.vendasDia.reduce((soma, b) => soma + b.valor, 0));
  protected readonly maiorVenda = computed(() => Math.max(...this.vendasDia.map((b) => b.valor)));
  protected readonly totalPagamentos = computed(() => this.pagamentos.reduce((soma, b) => soma + b.valor, 0));
  protected readonly maiorProduto = computed(() => Math.max(...this.maisVendidos.map((b) => b.valor)));

  protected alturaVendas(valor: number): number {
    return (valor / this.maiorVenda()) * 100;
  }

  protected percentual(valor: number, total: number): number {
    return (valor / total) * 100;
  }
}
