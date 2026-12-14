import { API } from '../../../core/config/caminhos';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs';
import { SelectComponent } from '../../../shared/admin-ui/select.component';
import { OpcaoSelect } from '../../../shared/admin-ui/select.component';
import { CaixaService, ResumoCaixa } from '../caixa/caixa.service';

interface PedidoHistoricoApi {
  registradoEm: string;
  valorTotal: number;
}

type Agrupamento = 'dia' | 'semana' | 'mes';

interface Intervalo {
  rotulo: string;
  entradas: number;
  saidas: number;
  lucro: number;
}

const MASCARA_VALOR = 'R$ ••••';
const NOMES_MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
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

/** Lê uma data do input (AAAA-MM-DD) no fuso local. */
function dataLocal(texto: string): Date {
  const [ano, mes, dia] = texto.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

function rotuloDia(data: Date): string {
  return `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}`;
}

@Component({
  selector: 'app-relatorios',
  imports: [SelectComponent],
  template: `
    <header class="separador">
      <p class="rotulo">Análise</p>
      <h1>Relatórios</h1>
    </header>

    <section class="filtros" aria-label="Filtros do relatório">
      <div class="linha-filtros">
        <app-select class="campo-select" rotulo="Agrupar por" [opcoes]="opcoesAgrupamento" [valor]="agrupamento()" (alterado)="escolherAgrupamento($event)" />
        <div class="painel-intervalo" aria-label="Período personalizado">
          <label class="campo">
            <span>De</span>
            <input type="date" [value]="dataDe()" (change)="definirData('de', $event)" />
          </label>
          <label class="campo">
            <span>Até</span>
            <input type="date" [value]="dataAte()" (change)="definirData('ate', $event)" />
          </label>
        </div>
      </div>
    </section>

    <section class="kpis">
      <article class="kpi">
        <span>Entradas</span>
        <strong>{{ mostrar(totalEntradas()) }}</strong>
      </article>
      <article class="kpi">
        <span>Saídas</span>
        <strong>{{ mostrar(totalSaidas()) }}</strong>
      </article>
      <article class="kpi" [class.positivo]="totalLucro() >= 0" [class.negativo]="totalLucro() < 0">
        <span>Lucro</span>
        <strong>{{ mostrar(totalLucro()) }}</strong>
      </article>
    </section>

    @if (!ocultarValores()) {
    <section class="grade-pizza">
    <section class="card" aria-label="Vendas por semana">
      <header class="card-cabecalho">
        <h2>Vendas {{ rotuloAgrupamento() }}</h2>
        <span class="total">{{ formatar(totalEntradas()) }}</span>
      </header>
      <div class="grafico">
        <div class="eixo" aria-hidden="true">
          @for (marca of marcasVendas(); track $index) {
            <div class="marca" [style.bottom]="posicaoEixo(marca.fracao, 26)">
              <span class="rotulo-eixo">{{ marca.rotulo }}</span>
            </div>
          }
        </div>
        <div class="colunas">
          @for (b of intervalos(); track $index) {
            <div class="coluna" [title]="b.rotulo + ': ' + formatar(b.entradas)">
              <div class="area">
                <span class="valor-coluna">{{ formatarCompacto(b.entradas) }}</span>
                <div class="barra-vertical" [style.height.%]="alturaEm(b.entradas, maiorEntrada())"></div>
              </div>
              <span class="rotulo-coluna">{{ b.rotulo }}</span>
            </div>
          } @empty {
            <p class="vazio">Sem vendas no período.</p>
          }
        </div>
      </div>
    </section>
    <section class="card pizza-card" aria-label="Proporção de entradas e saídas">
      <header class="card-cabecalho">
        <h2>Entradas e saídas</h2>
      </header>
      <!-- Valores lado a lado e uma barra fina com a proporção entre eles. -->
      <div class="proporcao">
        <div class="valores">
          <div>
            <span class="rotulo-valor"><i class="ponto entrada"></i> Entradas</span>
            <strong>{{ formatar(totalEntradas()) }}</strong>
            <small>{{ percentualEntradas() }}% do movimento</small>
          </div>
          <div class="direita">
            <span class="rotulo-valor"><i class="ponto saida"></i> Saídas</span>
            <strong>{{ formatar(totalSaidas()) }}</strong>
            <small>{{ 100 - percentualEntradas() }}% do movimento</small>
          </div>
        </div>
        <div class="trilha" role="img" [attr.aria-label]="'Entradas ' + percentualEntradas() + '%, saídas ' + (100 - percentualEntradas()) + '%'">
          <span class="parte entrada" [style.width.%]="percentualEntradas()"></span>
          <span class="parte saida" [style.width.%]="100 - percentualEntradas()"></span>
        </div>
        <div class="saldo">
          <span>Saldo líquido no período</span>
          <strong [class.negativo]="totalLucro() < 0">{{ formatar(totalLucro()) }}</strong>
        </div>
      </div>
    </section>
    </section>
    }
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
      color: var(--vinho, #5c1616);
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
    .linha-filtros {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 12px;
    }
    .campo-select {
      width: 260px;
      max-width: 100%;
    }
    .painel-intervalo {
      display: flex;
      align-items: flex-end;
      gap: 12px;
    }
    .campo {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .campo span {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    .campo input {
      height: 44px;
      padding: 0 12px;
      box-sizing: border-box;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
      color: #2a2a2a;
    }
    .campo input:focus {
      outline: none;
      border-color: var(--vinho, #5c1616);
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
      background: var(--vinho, #5c1616);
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
      color: var(--vinho, #5c1616);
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
      color: var(--vinho, #5c1616);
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
      background: var(--vinho, #5c1616);
    }
    .ponto.saida,
    .barra-vertical.saida {
      background: #c9bfb2;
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
      border-radius: 6px 6px 0 0;
      background: var(--vinho, #5c1616);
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
      position: relative;
    }
    .valor-barra {
      position: absolute;
      bottom: 100%;
      left: 50%;
      transform: translateX(-50%);
      margin-bottom: 4px;
      font-size: 11px;
      font-weight: 600;
      white-space: nowrap;
      color: #2a2a2a;
    }
    .lucro {
      font-size: 13px;
      font-weight: 700;
    }
    .lucro.positivo {
      color: #2e7d32;
    }
    .lucro.negativo {
      color: var(--vinho, #5c1616);
    }
    .grafico {
      position: relative;
      flex: 1;
      display: flex;
      flex-direction: column;
      padding-left: 62px;
      min-height: 220px;
    }
    .eixo {
      position: absolute;
      left: 0;
      right: 0;
      top: 0;
      bottom: 0;
      pointer-events: none;
    }
    .marca {
      position: absolute;
      left: 62px;
      right: 0;
      height: 0;
      border-top: 1px solid #ece6da;
    }
    .rotulo-eixo {
      position: absolute;
      right: 100%;
      margin-right: 8px;
      transform: translateY(-50%);
      font-size: 11px;
      color: #8a8a8a;
      white-space: nowrap;
    }
    .titulo-eixo-y {
      position: absolute;
      left: 0;
      top: 50%;
      transform: translate(-50%, -50%) rotate(-90deg);
      font-size: 12px;
      color: #6b6b6b;
    }
    .grafico .colunas {
      flex: 1;
    }
    .grade-pizza {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 16px;
      margin-top: 16px;
    }
    @media (max-width: 960px) {
      .grade-pizza {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .pizza-card {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .pizza-card .proporcao {
      flex: 1;
      justify-content: center;
    }
    .proporcao {
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding-top: 4px;
    }
    .valores {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    .valores > div {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .valores .direita {
      align-items: flex-end;
      text-align: right;
    }
    .rotulo-valor {
      display: inline-flex;
      align-items: center;
      font-size: 13px;
      font-weight: 500;
      color: #6b6259;
    }
    .valores strong {
      font-family: var(--fonte-titulo);
      font-size: 30px;
      font-weight: 500;
      letter-spacing: -0.01em;
      font-variant-numeric: tabular-nums;
      color: #2a2320;
    }
    .valores small {
      font-size: 12px;
      color: #8a8178;
    }
    .trilha {
      display: flex;
      gap: 3px;
      height: 8px;
      overflow: hidden;
      border-radius: 999px;
      background: var(--areia, #ede5da);
    }
    .parte {
      display: block;
      height: 100%;
      transition: width 0.3s ease;
    }
    .parte.entrada {
      background: var(--vinho, #5c1616);
    }
    .parte.saida {
      background: #c9bfb2;
    }
    .saldo {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      margin-top: 4px;
      padding-top: 16px;
      border-top: 1px solid var(--areia, #ede5da);
      font-size: 14px;
      color: #6b6259;
    }
    .saldo strong {
      font-size: 20px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--vinho, #5c1616);
    }
    .saldo strong.negativo {
      color: #a2492f;
    }
    .valor-compacto {
      display: none;
    }
    .vazio {
      color: #8a8a8a;
    }
    /* Celular: KPIs empilhados, botões sem quebra e as colunas dos gráficos cabem na largura da tela. */
    @media (max-width: 767px) {
      .linha-filtros {
        width: 100%;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
      }
      .campo-select {
        width: 100%;
      }
      .painel-intervalo {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 10px;
        width: 100%;
      }
      :host {
        padding: 0 16px 24px;
      }
      .separador {
        margin-top: 24px;
        padding-top: 20px;
      }
      h1 {
        font-size: 28px;
      }
      /* No iPhone o campo de data tem largura própria e vaza: força a caber na coluna. */
      .campo {
        min-width: 0;
      }
      .campo input {
        display: block;
        width: 100%;
        min-width: 0;
        max-width: 100%;
        box-sizing: border-box;
        -webkit-appearance: none;
        appearance: none;
        text-align: left;
      }
      .campo input::-webkit-date-and-time-value {
        text-align: left;
      }
      .grupo button {
        white-space: nowrap;
        padding: 8px 10px;
        font-size: 13px;
      }
      .kpis {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .kpis > :last-child {
        grid-column: 1 / -1;
      }
      .kpi {
        padding: 14px;
      }
      .kpi strong {
        font-size: 22px;
        overflow-wrap: anywhere;
      }
      .colunas {
        grid-auto-columns: minmax(0, 1fr);
        overflow: visible;
      }
      .card {
        padding: 16px;
      }
      .grafico {
        padding-left: 50px;
      }
      .marca {
        left: 50px;
      }
      .valor-completo {
        display: none;
      }
      .valor-compacto {
        display: inline;
      }
      .valor-coluna,
      .lucro {
        font-size: 10px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RelatoriosComponent {
  private readonly http = inject(HttpClient);
  private readonly caixa = inject(CaixaService);
  private readonly destroyRef = inject(DestroyRef);

  /** Quando ligado, os valores em reais viram máscara e os gráficos somem. */
  readonly ocultarValores = input(false);

  /** Até 7 dias agrupa por dia; períodos maiores agrupam por semana. */
  protected readonly diasDoPeriodo = computed(() => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const [inicio, fim] = this.faixaDoPeriodo(hoje);
    return Math.max(1, Math.round((fim.getTime() - inicio.getTime()) / MILISSEGUNDOS_POR_DIA) + 1);
  });
  /** Agrupamento escolhido na tela; começa em semana. */
  protected readonly agrupamentoEscolhido = signal<Agrupamento | null>('semana');
  protected readonly opcoesAgrupamento: OpcaoSelect[] = [
    { valor: 'dia', rotulo: 'Dia' },
    { valor: 'semana', rotulo: 'Semana' },
    { valor: 'mes', rotulo: 'Mês' },
  ];
  protected readonly agrupamento = computed<Agrupamento>(() => {
    const escolhido = this.agrupamentoEscolhido();
    if (escolhido) {
      return escolhido;
    }
    const dias = this.diasDoPeriodo();
    if (dias <= 7) {
      return 'dia';
    }
    return dias >= 28 ? 'mes' : 'semana';
  });

  protected escolherAgrupamento(valor: string): void {
    this.agrupamentoEscolhido.set(valor as Agrupamento);
  }
  protected readonly rotuloAgrupamento = computed(() => ({ dia: 'por dia', semana: 'por semana', mes: 'por mês' })[this.agrupamento()]);
  protected readonly dataDe = signal('');
  protected readonly dataAte = signal('');

  /** Ao digitar uma data, o período passa a ser o intervalo escolhido. */
  protected definirData(campo: 'de' | 'ate', evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (campo === 'de') {
      this.dataDe.set(valor);
    } else {
      this.dataAte.set(valor);
    }
  }

  /** Início e fim do período: as datas escolhidas, ou os últimos 7 dias se nenhuma for escolhida. */
  private faixaDoPeriodo(hoje: Date): [Date, Date] {
    const fim = this.dataAte() ? dataLocal(this.dataAte()) : hoje;
    const inicio = this.dataDe() ? dataLocal(this.dataDe()) : new Date(fim.getFullYear(), fim.getMonth(), fim.getDate() - 6);
    return [inicio, fim];
  }

  private readonly pedidos = signal<PedidoHistoricoApi[]>([]);
  private readonly caixas = signal<ResumoCaixa[]>([]);

  /** Intervalos do período, do mais antigo ao mais recente, já com entradas, saídas e lucro. */
  protected readonly intervalos = computed<Intervalo[]>(() => {
    const agrupamento = this.agrupamento();
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const [inicioPeriodo, fimPeriodo] = this.faixaDoPeriodo(hoje);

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
    let indice = 0;
    let cursor = new Date(inicioPeriodo);
    while (cursor <= fimPeriodo) {
      const inicio = new Date(cursor);
      const fimDoGrupo =
        agrupamento === 'mes'
          ? new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0)
          : new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + (agrupamento === 'dia' ? 0 : 6));
      const fim = fimDoGrupo > fimPeriodo ? new Date(fimPeriodo) : fimDoGrupo;

      let entradas = 0;
      let saidas = 0;
      for (let d = new Date(inicio); d <= fim; d.setDate(d.getDate() + 1)) {
        const chave = chaveDia(d);
        entradas += entradasPorDia.get(chave) ?? 0;
        saidas += saidasPorDia.get(chave) ?? 0;
      }

      indice++;
      const rotulo =
        agrupamento === 'dia'
          ? `${String(inicio.getDate()).padStart(2, '0')}/${String(inicio.getMonth() + 1).padStart(2, '0')}`
          : agrupamento === 'mes'
            ? NOMES_MESES[inicio.getMonth()]
            : `Semana ${indice}`;
      lista.push({ rotulo, entradas, saidas, lucro: entradas - saidas });
      cursor = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate() + 1);
    }
    return lista;
  });

  protected readonly totalEntradas = computed(() => this.intervalos().reduce((soma, b) => soma + b.entradas, 0));
  protected readonly totalSaidas = computed(() => this.intervalos().reduce((soma, b) => soma + b.saidas, 0));
  protected readonly totalLucro = computed(() => this.totalEntradas() - this.totalSaidas());
  /** Parte das entradas no total movimentado (entradas + saídas), em porcentagem inteira. */
  protected readonly percentualEntradas = computed(() => {
    const total = this.totalEntradas() + this.totalSaidas();
    return total > 0 ? Math.round((this.totalEntradas() / total) * 100) : 0;
  });

  protected readonly maiorEntrada = computed(() => Math.max(0, ...this.intervalos().map((b) => b.entradas)));
  protected readonly maiorFluxo = computed(() =>
    Math.max(0, ...this.intervalos().flatMap((b) => [b.entradas, b.saidas])),
  );

  constructor() {
    this.http
      .get<PedidoHistoricoApi[]>(API.pedidos.historico)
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

  protected mostrar(valor: number): string {
    return this.ocultarValores() ? MASCARA_VALOR : this.formatar(valor);
  }

  /** Escala do gráfico: valor de cada linha de fundo, em 20%, 40%, 60%, 80% e 100% do maior valor. */
  private marcas(maior: number): { fracao: number; rotulo: string }[] {
    if (maior <= 0) {
      return [];
    }
    return [0.2, 0.4, 0.6, 0.8, 1].map((fracao) => ({
      fracao,
      rotulo: `R$ ${this.formatarCompacto(maior * fracao)}`,
    }));
  }

  protected readonly marcasVendas = computed(() => this.marcas(this.maiorEntrada()));
  protected readonly marcasFluxo = computed(() => this.marcas(this.maiorFluxo()));

  /** Posição da linha de fundo: acompanha a área das barras, que termina %dpx acima da base. */
  protected posicaoEixo(fracao: number, base: number): string {
    return `calc(${base}px + ${fracao} * (100% - ${base}px))`;
  }

  /** Versão curta para o celular: 2838 vira "2,8k". */
  protected formatarCompacto(valor: number): string {
    if (valor === 0) {
      return '—';
    }
    return Math.abs(valor) >= 1000 ? `${(valor / 1000).toFixed(1).replace('.', ',')}k` : String(Math.round(valor));
  }

  protected formatarCurto(valor: number): string {
    return valor === 0 ? '—' : formatadorReais.format(valor).replace(/,00$/, '');
  }

  protected alturaEm(valor: number, maior: number): number {
    return maior > 0 ? (valor / maior) * 100 : 0;
  }
}
