import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../../environments/environment';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { KpiCardComponent } from '../../../shared/admin-ui/kpi-card.component';
import { MesasService } from '../../garcom/mesas/mesas.service';
import { CaixaService } from '../caixa/caixa.service';
import { RelatoriosComponent } from '../relatorios/relatorios.component';

interface ItemHistoricoApi {
  nomeProduto: string;
  quantidade: number;
}

interface PedidoHistoricoApi {
  id: string;
  registradoEm: string;
  numeroMesa: number | null;
  status: string;
  valorTotal: number;
  descricao: string;
  inicioPreparo: string | null;
  finalizadoEm: string | null;
  itens: ItemHistoricoApi[];
}

const ROTULOS_STATUS: Record<string, string> = {
  REGISTRADO: 'Na fila',
  EM_PREPARO: 'Em preparo',
  NO_FORNO: 'No forno',
  PRONTO: 'Pronto para servir',
};

const TAMANHO_PAGINA_ANDAMENTO = 5;

const formatadorReais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** O servidor envia datas em UTC, sem indicar o fuso; aqui elas são lidas como UTC. */
function paraMilissegundos(texto: string): number {
  return new Date(texto.replace(/(\.\d{3})\d+/, '$1') + 'Z').getTime();
}

function ehDeHoje(registradoEm: string): boolean {
  return new Date(paraMilissegundos(registradoEm)).toDateString() === new Date().toDateString();
}

@Component({
  selector: 'app-visao-geral',
  imports: [CabecalhoPaginaComponent, KpiCardComponent, RelatoriosComponent],
  template: `
    <app-cabecalho-pagina rotulo="Painel" titulo="Visão geral" subtitulo="Resumo do dia" />

    <section class="grade">
      <app-kpi-card rotulo="Pedidos hoje" [valor]="pedidosHoje()" icone="lucideClipboardList" />
      <app-kpi-card rotulo="Faturamento" [valor]="faturamento()" icone="lucideReceipt" />
      <app-kpi-card rotulo="Mesas ocupadas" [valor]="mesasOcupadas()" icone="lucideUsers" />
      <app-kpi-card rotulo="Tempo médio de preparo" [valor]="tempoMedio()" icone="lucideClock" />
    </section>

    <section class="grade-duas">
      <article class="card andamento">
        <h2>Em andamento</h2>
        @for (pedido of andamentoPaginado(); track pedido.id) {
          <div class="linha-lista">
            <span><strong>Mesa {{ pedido.numeroMesa }}</strong> · {{ pedido.descricao }}</span>
            <span class="status">{{ rotuloStatus(pedido.status) }}</span>
          </div>
        } @empty {
          <p class="vazio">Nenhum pedido em andamento.</p>
        }
        @if (andamento().length > 0) {
          <nav class="paginacao" aria-label="Paginação">
            <button type="button" [disabled]="pagina() === 1" (click)="irPara(pagina() - 1)">Anterior</button>
            <span>Página {{ pagina() }} de {{ totalPaginas() }}</span>
            <button type="button" [disabled]="pagina() === totalPaginas()" (click)="irPara(pagina() + 1)">Próxima</button>
          </nav>
        }
      </article>
      <article class="card caixa">
        <h2>Caixa</h2>
        @if (caixaAberto() === null) {
          <p class="vazio">Carregando...</p>
        } @else if (caixaAberto()) {
          <p class="status-caixa aberto">Aberto</p>
          <p class="detalhe">Aberto desde {{ caixaAbertoEm() }}</p>
        } @else {
          <p class="status-caixa fechado">Fechado</p>
          <p class="detalhe">Nenhum caixa aberto no momento.</p>
        }
      </article>
    </section>

    <app-relatorios />
  `,
  styleUrls: ['../shared/pagina-admin.scss'],
  styles: [
    ':host { display: block; } :host .grade-duas { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; gap: 16px; align-items: stretch; } .card.andamento { min-width: 0; } .card.caixa { min-width: 0; } .status-caixa { font-size: 28px; font-weight: 700; margin: 8px 0 4px; } .status-caixa.aberto { color: #2e7d32; } .status-caixa.fechado { color: #7a1b22; } .detalhe { margin: 0; color: #6b6b6b; font-size: 14px; }.linha-lista { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid #ece6da; font-size: 15px; color: #2a2a2a; } .linha-lista:last-of-type { border-bottom: 0; } .linha-lista strong { font-weight: 600; } .linha-lista .status { font-size: 13px; color: #7a1b22; background: #f5ebdc; padding: 4px 10px; border-radius: 999px; white-space: nowrap; } .paginacao { display: flex; align-items: center; gap: 12px; margin-top: 12px; }.paginacao button { padding: 6px 12px; border-radius: 8px; border: 1px solid #ccc; background: #fff; cursor: pointer; } .paginacao button:disabled { opacity: 0.4; cursor: default; }',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisaoGeralComponent {
  private readonly http = inject(HttpClient);
  private readonly mesas = inject(MesasService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly caixa = inject(CaixaService);

  private readonly pedidos = signal<PedidoHistoricoApi[] | null>(null);
  private readonly mesasOcupadasNumero = signal<number | null>(null);
  protected readonly caixaAberto = signal<boolean | null>(null);
  protected readonly caixaAbertoEm = signal('');

  protected readonly pedidosDeHoje = computed(() =>
    (this.pedidos() ?? []).filter((pedido) => ehDeHoje(pedido.registradoEm)),
  );
  protected readonly pedidosHoje = computed(() => String(this.pedidosDeHoje().length));
  protected readonly faturamento = computed(() =>
    formatadorReais.format(this.pedidosDeHoje().reduce((total, pedido) => total + pedido.valorTotal, 0)),
  );
  protected readonly mesasOcupadas = computed(() => {
    const numero = this.mesasOcupadasNumero();
    return numero === null ? '—' : String(numero);
  });

  /** Tempo médio entre o início do preparo e a finalização, dos pedidos de hoje já prontos. */
  protected readonly tempoMedio = computed(() => {
    const duracoes = this.pedidosDeHoje()
      .filter((pedido) => pedido.inicioPreparo && pedido.finalizadoEm)
      .map((pedido) => paraMilissegundos(pedido.finalizadoEm!) - paraMilissegundos(pedido.inicioPreparo!));
    if (duracoes.length === 0) {
      return '—';
    }
    const minutos = duracoes.reduce((total, ms) => total + ms, 0) / duracoes.length / 60000;
    return `${Math.round(minutos)} min`;
  });

  /** Em andamento: pedidos de hoje ainda não entregues, ordenados por mesa e depois por chegada. */
  protected readonly andamento = computed(() =>
    this.pedidosDeHoje()
      .filter((pedido) => pedido.status !== 'ENTREGUE')
      .sort(
        (a, b) =>
          (a.numeroMesa ?? 0) - (b.numeroMesa ?? 0) ||
          paraMilissegundos(a.registradoEm) - paraMilissegundos(b.registradoEm),
      ),
  );

  protected readonly pagina = signal(1);
  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.andamento().length / TAMANHO_PAGINA_ANDAMENTO)),
  );
  protected readonly andamentoPaginado = computed(() => {
    const inicio = (this.pagina() - 1) * TAMANHO_PAGINA_ANDAMENTO;
    return this.andamento().slice(inicio, inicio + TAMANHO_PAGINA_ANDAMENTO);
  });

  constructor() {
    this.http
      .get<PedidoHistoricoApi[]>(`${environment.apiUrl}/pedidos/historico`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((lista) => this.pedidos.set(lista));
    this.caixa
      .atual()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((resumo) => {
        this.caixaAberto.set(resumo !== null);
        this.caixaAbertoEm.set(
          resumo
            ? new Date(paraMilissegundos(resumo.abertoEm)).toLocaleString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '',
        );
      });
    this.mesas
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((lista) => this.mesasOcupadasNumero.set(lista.filter((mesa) => mesa.status === 'OCUPADA').length));
  }

  protected irPara(numero: number): void {
    this.pagina.set(Math.min(Math.max(1, numero), this.totalPaginas()));
  }

  protected rotuloStatus(status: string): string {
    return ROTULOS_STATUS[status] ?? status;
  }
}
