import { API } from '../../../core/config/caminhos';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff } from '@ng-icons/lucide';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { PaginacaoComponent } from '../../../shared/admin-ui/paginacao.component';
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
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  REGISTRADO: 'Na fila',
  EM_PREPARO: 'Em preparo',
  NO_FORNO: 'No forno',
  PRONTO: 'Pronto para servir',
};

const TAMANHO_PAGINA_ANDAMENTO = 5;

const CHAVE_OCULTAR_VALORES = 'visaoGeral.ocultarValores';
const MASCARA_VALOR = 'R$ ••••';

/** Os valores abrem ocultos; só ficam visíveis se a pessoa tiver desligado essa opção antes. */
function lerOcultarValores(): boolean {
  try {
    return localStorage.getItem(CHAVE_OCULTAR_VALORES) !== '0';
  } catch {
    return true;
  }
}

function gravarOcultarValores(ocultar: boolean): void {
  try {
    localStorage.setItem(CHAVE_OCULTAR_VALORES, ocultar ? '1' : '0');
  } catch {
    // Sem armazenamento a escolha vale só nesta tela.
  }
}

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
  imports: [RouterLink, CabecalhoPaginaComponent, KpiCardComponent, RelatoriosComponent, NgIcon, PaginacaoComponent],
  viewProviders: [provideIcons({ lucideEye, lucideEyeOff })],
  template: `
    <app-cabecalho-pagina titulo="Visão geral" subtitulo="Resumo do dia">
      <button
        type="button"
        class="botao-ocultar"
        [attr.aria-pressed]="ocultos()"
        (click)="alternarOcultos()"
      >
        <ng-icon [name]="ocultos() ? 'lucideEye' : 'lucideEyeOff'" />
        {{ ocultos() ? 'Mostrar valores' : 'Ocultar valores' }}
      </button>
    </app-cabecalho-pagina>

    <section class="grade">
      <app-kpi-card rotulo="Pedidos hoje" [valor]="pedidosHoje()" icone="lucideClipboardList" />
      <app-kpi-card rotulo="Faturamento" [valor]="ocultos() ? mascara : faturamento()" icone="lucideReceipt" />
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
          <p class="vazio-card">Nenhum pedido em andamento.</p>
        }
        @if (totalPaginas() > 1) {
          <app-paginacao [pagina]="pagina()" [totalPaginas]="totalPaginas()" (mudarPagina)="irPara($event)" />
        }
        <a class="link-rodape" routerLink="../pedidos">Ver todos os pedidos →</a>
      </article>
      <article class="card caixa">
        @if (caixaAberto() === null) {
          <p class="vazio">Carregando...</p>
        } @else if (caixaAberto()) {
          <h2>Caixa</h2>
          <p class="status-caixa aberto"><span class="ponto-status" aria-hidden="true"></span> Aberto</p>
          <p class="detalhe">desde {{ caixaAbertoEm() }}</p>
          <a class="link-rodape" routerLink="../caixa">Abrir detalhes do caixa →</a>
        } @else {
          <h2>Caixa</h2>
          <p class="status-caixa fechado">Fechado</p>
          <p class="detalhe">Nenhum caixa aberto no momento.</p>
          <a class="link-rodape" routerLink="../caixa">Abrir o caixa →</a>
        }
      </article>
    </section>

    <app-relatorios [ocultarValores]="ocultos()" />
  `,
  styleUrls: ['../shared/pagina-admin.scss'],
  styles: `
    :host { display: block; }
    /* Botão discreto de mostrar/ocultar valores, com texto. */
    .botao-ocultar { display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 14px; border: 1px solid #e5ddd3; border-radius: 10px; background: #fff; color: #4a2a26; font: inherit; font-size: 13.5px; font-weight: 500; white-space: nowrap; cursor: pointer; transition: border-color 0.15s ease, background-color 0.15s ease; }
    .botao-ocultar:hover { border-color: #d6c9b8; background: var(--creme, #f6f1ea); }
    .botao-ocultar ng-icon { font-size: 16px; color: var(--vinho, #5c1616); }
    /* Os dois cards na mesma altura, lado a lado. */
    :host .grade-duas { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; gap: 16px; align-items: stretch; }
    .card { border: 1px solid #e5ddd3; }
    .card.andamento, .card.caixa { min-width: 0; }
    /* As duas caixas com a mesma altura; o rodapé de cada uma vai para o fim. */
    .card.andamento, .card.caixa { display: flex; flex-direction: column; }
    .card.andamento, .card.caixa { align-self: stretch; height: 100%; }
    /* O rodapé (link) sempre no fim, alinhado entre as duas caixas. */
    .card .link-rodape { margin-top: auto; }
    .card.andamento app-paginacao { margin-top: 8px; }
    .vazio-card { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 64px; margin: 0 0 16px; border: 1px dashed #e5ddd3; border-radius: 10px; background: var(--creme, #f6f1ea); color: #6b6259; font-size: 14px; }
    .card.caixa .detalhe { margin-bottom: 16px; }
    .status-caixa { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 2px; font-size: 22px; font-weight: 600; }
    .status-caixa.aberto { color: #3f6b48; }
    .status-caixa.fechado { color: var(--vinho, #5c1616); }
    .ponto-status { width: 9px; height: 9px; border-radius: 50%; background: #3a9b4f; box-shadow: 0 0 0 3px #e3f0e5; }
    .detalhe { margin: 0; color: #6b6259; font-size: 14px; }
    .link-rodape { align-self: flex-start; margin-top: 16px; padding-top: 12px; width: 100%; border-top: 1px solid var(--areia, #ede5da); color: var(--vinho, #5c1616); font-size: 13.5px; font-weight: 600; text-decoration: none; }
    .link-rodape:hover { text-decoration: underline; text-underline-offset: 3px; }
    .linha-lista { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--areia, #ede5da); font-size: 14.5px; color: #2a2a2a; }
    .linha-lista:last-of-type { border-bottom: 0; }
    .linha-lista strong { font-weight: 600; }
    .linha-lista .status { padding: 3px 10px; border: 1px solid #e5ddd3; border-radius: 999px; background: var(--creme, #f6f1ea); color: #5f574c; font-size: 12px; font-weight: 600; white-space: nowrap; }
    @media (max-width: 767px) {
      :host .grade-duas { grid-template-columns: minmax(0, 1fr) !important; }
      /* Indicadores em 2 colunas e mais compactos no celular. */
      :host .grade { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 10px; }
      :host .grade app-kpi-card { --kpi-padding: 14px; --kpi-valor: 22px; --kpi-rotulo: 13px; }
      .botao-ocultar { height: 34px; padding: 0 12px; font-size: 13px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisaoGeralComponent {
  private readonly http = inject(HttpClient);
  private readonly mesas = inject(MesasService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly caixa = inject(CaixaService);

  protected readonly mascara = MASCARA_VALOR;
  protected readonly ocultos = signal(lerOcultarValores());

  private readonly pedidos = signal<PedidoHistoricoApi[] | null>(null);
  private readonly mesasOcupadasNumero = signal<number | null>(null);
  protected readonly caixaAberto = signal<boolean | null>(null);
  protected readonly caixaAbertoEm = signal('');

  protected readonly pedidosDeHoje = computed(() =>
    (this.pedidos() ?? []).filter((pedido) => ehDeHoje(pedido.registradoEm) && pedido.status !== 'CANCELADO'),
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
      .get<PedidoHistoricoApi[]>(API.pedidos.historico)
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

  protected alternarOcultos(): void {
    this.ocultos.update((ocultar) => {
      gravarOcultarValores(!ocultar);
      return !ocultar;
    });
  }

  protected irPara(numero: number): void {
    this.pagina.set(Math.min(Math.max(1, numero), this.totalPaginas()));
  }

  protected rotuloStatus(status: string): string {
    return ROTULOS_STATUS[status] ?? status;
  }
}
