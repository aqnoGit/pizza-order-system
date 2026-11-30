import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CaixaService, ResumoCaixa } from '../caixa/caixa.service';

interface PedidoHistoricoApi {
  registradoEm: string;
  valorTotal: number;
}

type Agrupamento = 'dia' | 'semana';

interface Intervalo {
  rotulo: string;
  entradas: number;
  saidas: number;
  lucro: number;
}

const PERIODOS_EM_DIAS = [7, 30, 90];
const MILISSEGUNDOS_POR_DIA = 86400000;

const formatadorReais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** O servidor envia datas em UTC, sem indicar o fuso; aqui elas são lidas como UTC. */
function paraMilissegundos(texto: string): number {
  return new Date(texto.replace(/(\.\d{3})\d+/, '$1') + 'Z').getTime();
}

/** Número do dia no fuso local, no formato AAAAMMDD, para comparar dias sem horário. */
function chaveDia(data: Date): number {
  return data.getFullYear() * 10000 + (data.getMonth() + 1) * 100 + data.getDate();
}

function chaveDeMilissegundos(ms: number): number {
  return chaveDia(new Date(ms));
}

function rotuloDia(data: Date): string {
  return `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}`;
}

@Component({
  selector: 'app-relatorios',
  template: `
    <header class="separador">
      <p class="rotulo">Análise</p>
      <h1>Relatórios</h1>
    </header>

    <section class="filtros" aria-label="Filtros do relatório">
      <div class="grupo" role="group" aria-label="Período">
        @for (dias of periodos; track dias) {
          <button type="button" [class.ativo]="periodoDias() === dias" (click)="periodoDias.set(dias)">
            Últimos {{ dias }} dias
          </button>
        }
      </div>
      <div class="grupo" role="group" aria-label="Agrupamento">
        <button type="button" [class.ativo]="agrupamento() === 'dia'" (click)="agrupamento.set('dia')">Por dia</button>
        <button type="button" [class.ativo]="agrupamento() === 'semana'" (click)="agrupamento.set('semana')">Por semana</button>
      </div>
    </section>

    <section class="kpis">
      <article class="kpi">
        <span>Entradas</span>
        <strong>{{ formatar(totalEntradas()) }}</strong>
      </article>
      <article class="kpi">
        <span>Saídas</span>
        <strong>{{ formatar(totalSaidas()) }}</strong>
      </article>
      <article class="kpi" [class.positivo]="totalLucro() >= 0" [class.negativo]="totalLucro() < 0">
        <span>Lucro</span>
        <strong>{{ formatar(totalLucro()) }}</strong>
      </article>
    </section>

    <section class="grade">
      <article class="card">
        <header class="card-cabecalho">
          <h2>Vendas {{ agrupamento() === 'dia' ? 'por dia' : 'por semana' }}</h2>
          <span class="total">{{ formatar(totalEntradas()) }}</span>
        </header>
        <div class="colunas">
          @for (b of intervalos(); track $index) {
            <div class="coluna" [title]="b.rotulo + ': ' + formatar(b.entradas)">
              <div class="area">
                <span class="valor-coluna">{{ formatarCurto(b.entradas) }}</span>
                <div class="barra-vertical" [style.height.%]="alturaEm(b.entradas, maiorEntrada())"></div>
              </div>
              <span class="rotulo-coluna">{{ b.rotulo }}</span>
            </div>
          } @empty {
            <p class="vazio">Sem vendas no período.</p>
          }
        </div>
      </article>

      <article class="card">
        <header class="card-cabecalho">
          <h2>Fluxo de entradas e saídas</h2>
          <div class="legenda-fluxo">
            <span><i class="ponto entrada"></i> Entradas</span>
            <span><i class="ponto saida"></i> Saídas</span>
          </div>
        </header>
        <div class="colunas fluxo">
          @for (b of intervalos(); track $index) {
            <div class="coluna-fluxo" [title]="b.rotulo + ' · entradas ' + formatar(b.entradas) + ' · saídas ' + formatar(b.saidas)">
              <div class="area">
                <div class="pares">
                  <div class="barra-vertical entrada" [style.height.%]="alturaEm(b.entradas, maiorFluxo())"></div>
                  <div class="barra-vertical saida" [style.height.%]="alturaEm(b.saidas, maiorFluxo())"></div>
                </div>
              </div>
              <span class="rotulo-coluna">{{ b.rotulo }}</span>
              <span class="lucro" [class.positivo]="b.lucro >= 0" [class.negativo]="b.lucro < 0">{{ formatarCurto(b.lucro) }}</span>
            </div>
          } @empty {
            <p class="vazio">Sem movimento no período.</p>
          }
        </div>
      </article>
    </section>
  `,
  styles: `
    :host {
      display: block;
      padding: 0 32px 32px;
      color: #2a2a2a;
    }
    .separador {
      margin-top: 32px;
      padding-top: 28px;
      border-top: 1px solid #ddd5c6;
    }
    .rotulo {
      margin: 0 0 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #7a1b22;
    }
    h1 {
      margin: 0;
      font-family: var(--fonte-titulo);
      font-size: 36px;
      font-weight: 400;
    }
    .filtros {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      justify-content: space-between;
      padding-top: 16px;
    }
    .grupo {
      display: inline-flex;
      gap: 6px;
      background: #fff;
      padding: 4px;
      border-radius: 10px;
    }
    .grupo button {
      border: none;
      background: transparent;
      padding: 8px 14px;
      border-radius: 8px;
      font: inherit;
      font-size: 14px;
      color: #6b6b6b;
      cursor: pointer;
    }
    .grupo button.ativo {
      background: #7a1b22;
      color: #fff;
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      padding-top: 16px;
    }
    .kpi {
      background: #fff;
      border-radius: 12px;
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .kpi span {
      font-size: 14px;
      color: #6b6b6b;
    }
    .kpi strong {
      font-size: 24px;
      color: #2a2a2a;
    }
    .kpi.positivo strong {
      color: #2e7d32;
    }
    .kpi.negativo strong {
      color: #7a1b22;
    }
    .grade {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 16px;
      padding-top: 16px;
    }
    @media (max-width: 960px) {
      .grade {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .card {
      padding: 22px 24px;
      border-radius: 12px;
      background: #fff;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .card-cabecalho {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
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
    .legenda-fluxo {
      display: flex;
      gap: 16px;
      font-size: 14px;
      color: #6b6b6b;
    }
    .ponto {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      margin-right: 6px;
    }
    .ponto.entrada,
    .barra-vertical.entrada {
      background: linear-gradient(180deg, #a13337 0%, #7a1b22 100%);
    }
    .ponto.saida,
    .barra-vertical.saida {
      background: linear-gradient(180deg, #cfc7bb 0%, #a9a196 100%);
    }
    .colunas {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(40px, 1fr);
      gap: 10px;
      align-items: stretch;
      min-height: 220px;
      flex: 1;
      overflow-x: auto;
      background-image: repeating-linear-gradient(
        to top,
        transparent 0,
        transparent calc(20% - 1px),
        #ece6da calc(20% - 1px),
        #ece6da 20%
      );
      background-size: 100% 100%;
      background-repeat: no-repeat;
    }
    .coluna {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .area {
      flex: 1;
      min-height: 0;
      width: 100%;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
    }
    .barra-vertical {
      width: 100%;
      max-width: 48px;
      min-height: 4px;
      border-radius: 10px 10px 4px 4px;
      background: linear-gradient(180deg, #a13337 0%, #7a1b22 100%);
      transition: opacity 0.2s ease;
    }
    .coluna:hover .barra-vertical,
    .coluna-fluxo:hover .barra-vertical {
      opacity: 0.8;
    }
    .valor-coluna {
      font-size: 13px;
      font-weight: 600;
    }
    .rotulo-coluna {
      font-size: 13px;
      color: #6b6b6b;
    }
    .coluna-fluxo {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .coluna,
    .coluna-fluxo {
      position: relative;
    }
    .area {
      position: absolute;
      left: 0;
      right: 0;
      top: 0;
    }
    .coluna .area {
      bottom: 26px;
    }
    .coluna-fluxo .area {
      bottom: 48px;
    }
    .coluna > .rotulo-coluna {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      text-align: center;
    }
    .coluna-fluxo > .rotulo-coluna {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 24px;
      text-align: center;
    }
    .coluna-fluxo > .lucro {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      text-align: center;
    }
    .pares {
      display: flex;
      align-items: flex-end;
      gap: 4px;
      width: 100%;
      height: 100%;
      justify-content: center;
    }
    .pares .barra-vertical {
      max-width: 22px;
      flex: 1;
    }
    .lucro {
      font-size: 13px;
      font-weight: 700;
    }
    .lucro.positivo {
      color: #2e7d32;
    }
    .lucro.negativo {
      color: #7a1b22;
    }
    .vazio {
      color: #8a8a8a;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RelatoriosComponent {
  private readonly http = inject(HttpClient);
  private readonly caixa = inject(CaixaService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly periodos = PERIODOS_EM_DIAS;
  protected readonly periodoDias = signal(7);
  protected readonly agrupamento = signal<Agrupamento>('dia');

  private readonly pedidos = signal<PedidoHistoricoApi[]>([]);
  private readonly caixas = signal<ResumoCaixa[]>([]);

  /** Intervalos do período, do mais antigo ao mais recente, já com entradas, saídas e lucro. */
  protected readonly intervalos = computed<Intervalo[]>(() => {
    const dias = this.periodoDias();
    const tamanho = this.agrupamento() === 'dia' ? 1 : 7;
    const quantidade = Math.ceil(dias / tamanho);
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const entradasPorDia = new Map<number, number>();
    for (const pedido of this.pedidos()) {
      const chave = chaveDeMilissegundos(paraMilissegundos(pedido.registradoEm));
      entradasPorDia.set(chave, (entradasPorDia.get(chave) ?? 0) + pedido.valorTotal);
    }

    const saidasPorDia = new Map<number, number>();
    for (const caixa of this.caixas()) {
      for (const saida of caixa.saidas) {
        const chave = chaveDeMilissegundos(paraMilissegundos(saida.registradaEm));
        saidasPorDia.set(chave, (saidasPorDia.get(chave) ?? 0) + saida.valor);
      }
    }

    const lista: Intervalo[] = [];
    for (let k = 0; k < quantidade; k++) {
      const fim = new Date(hoje);
      fim.setDate(hoje.getDate() - (quantidade - 1 - k) * tamanho);
      const inicio = new Date(fim);
      inicio.setDate(fim.getDate() - (tamanho - 1));

      let entradas = 0;
      let saidas = 0;
      for (let d = new Date(inicio); d <= fim; d.setDate(d.getDate() + 1)) {
        const chave = chaveDia(d);
        entradas += entradasPorDia.get(chave) ?? 0;
        saidas += saidasPorDia.get(chave) ?? 0;
      }

      const rotulo = tamanho === 1 ? rotuloDia(fim) : `${rotuloDia(inicio)} a ${rotuloDia(fim)}`;
      lista.push({ rotulo, entradas, saidas, lucro: entradas - saidas });
    }
    return lista;
  });

  protected readonly totalEntradas = computed(() => this.intervalos().reduce((soma, b) => soma + b.entradas, 0));
  protected readonly totalSaidas = computed(() => this.intervalos().reduce((soma, b) => soma + b.saidas, 0));
  protected readonly totalLucro = computed(() => this.totalEntradas() - this.totalSaidas());
  protected readonly maiorEntrada = computed(() => Math.max(0, ...this.intervalos().map((b) => b.entradas)));
  protected readonly maiorFluxo = computed(() =>
    Math.max(0, ...this.intervalos().flatMap((b) => [b.entradas, b.saidas])),
  );

  constructor() {
    this.http
      .get<PedidoHistoricoApi[]>(`${environment.apiUrl}/pedidos/historico`)
      .pipe(
        catchError(() => of([] as PedidoHistoricoApi[])),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lista) => this.pedidos.set(lista));

    forkJoin({
      historico: this.caixa.historico().pipe(catchError(() => of([] as ResumoCaixa[]))),
      atual: this.caixa.atual().pipe(catchError(() => of(null))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ historico, atual }) => {
        this.caixas.set(atual ? [...historico, atual] : historico);
      });
  }

  protected formatar(valor: number): string {
    return formatadorReais.format(valor);
  }

  protected formatarCurto(valor: number): string {
    return valor === 0 ? '—' : formatadorReais.format(valor).replace(/,00$/, '');
  }

  protected alturaEm(valor: number, maior: number): number {
    return maior > 0 ? (valor / maior) * 100 : 0;
  }
}
