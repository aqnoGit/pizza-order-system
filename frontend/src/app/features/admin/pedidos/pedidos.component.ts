import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { environment } from '../../../../environments/environment';
import { SelectComponent } from '../../../shared/admin-ui/select.component';
import { TabelaAdminComponent } from '../../../shared/admin-ui/tabela-admin.component';

type Periodo = 'hoje' | 'ontem' | '7dias' | '30dias' | 'todos' | 'personalizado';


interface Pedido {
  id: string;
  data: string;
  hora: string;
  pedido: string;
  origem: string;
  itens: string;
  valor: number;
  status: string;
  classe: string;
  pago: boolean;
}

type FiltroPagamento = 'todos' | 'pagos' | 'naoPagos';

const OPCOES_PAGAMENTO: { valor: FiltroPagamento; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos os pagamentos' },
  { valor: 'pagos', rotulo: 'Pagos' },
  { valor: 'naoPagos', rotulo: 'Não pagos' },
];

const ROTULOS_OPCOES: { valor: Periodo; rotulo: string }[] = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: 'ontem', rotulo: 'Ontem' },
  { valor: '7dias', rotulo: 'Últimos 7 dias' },
  { valor: '30dias', rotulo: 'Últimos 30 dias' },
  { valor: 'todos', rotulo: 'Todo o histórico' },
  { valor: 'personalizado', rotulo: 'Personalizado' },
];

/** Data local no formato AAAA-MM-DD, usada para comparar períodos. */
function isoDeDias(diasAtras: number): string {
  const data = new Date();
  data.setDate(data.getDate() - diasAtras);
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

/** Cor do selo de status: vinho para pago, verde para pronto, bege para o que ainda está em produção. */
function classeDe(status: string): string {
  switch (status) {
    case 'Pago':
      return 'pago';
    case 'Pronto':
      return 'pronto';
    case 'Cancelado':
      return 'cancelado';
    default:
      return 'preparo';
  }
}

interface PedidoHistoricoApi {
  id: string;
  registradoEm: string;
  numeroMesa: number | null;
  status: string;
  valorTotal: number;
  descricao: string;
}

const ROTULOS_STATUS: Record<string, string> = {
  REGISTRADO: 'Registrado',
  EM_PREPARO: 'Em preparo',
  NO_FORNO: 'No forno',
  PRONTO: 'Pronto',
  ENTREGUE: 'Entregue',
};

/** O servidor envia as datas em UTC, sem indicar o fuso; aqui são convertidas para a hora local. */
function paraPedido(api: PedidoHistoricoApi): Pedido {
  const momento = new Date(api.registradoEm.replace(/(\.\d{3})\d+/, '$1') + 'Z');
  const status = ROTULOS_STATUS[api.status] ?? api.status;
  const dia = String(momento.getDate()).padStart(2, '0');
  const mes = String(momento.getMonth() + 1).padStart(2, '0');
  const hora = String(momento.getHours()).padStart(2, '0');
  const minuto = String(momento.getMinutes()).padStart(2, '0');
  return {
    id: api.id,
    data: `${momento.getFullYear()}-${mes}-${dia}`,
    hora: `${hora}:${minuto}`,
    pedido: `#${api.id.slice(0, 6).toUpperCase()}`,
    origem: api.numeroMesa !== null ? `Salão · Mesa ${String(api.numeroMesa).padStart(2, '0')}` : 'Online',
    itens: api.descricao,
    valor: api.valorTotal,
    status,
    classe: classeDe(status),
    // O sistema ainda não registra pagamento; por enquanto, pedido entregue conta como pago.
    pago: api.status === 'ENTREGUE',
  };
}

@Component({
  selector: 'app-pedidos',
  imports: [CurrencyPipe, SelectComponent, TabelaAdminComponent],
  template: `
    <header class="cabecalho">
      <div>
        <h1>Histórico de pedidos</h1>
      </div>
      <p class="resumo">{{ quantidade() }} pedidos · {{ total() | currency: 'BRL' : 'symbol' : '1.2-2' }}</p>
    </header>

    <section class="filtros" aria-label="Filtrar por período">
      <div class="linha-filtros">
      @if (periodo() === 'personalizado') {
        <div class="painel-intervalo">
          <label class="campo">
            <span>De</span>
            <input type="date" [value]="de()" (change)="definirData('de', $event)" />
          </label>
          <label class="campo">
            <span>Até</span>
            <input type="date" [value]="ate()" (change)="definirData('ate', $event)" />
          </label>
          <button type="button" class="voltar" (click)="escolherPeriodo('7dias')">Voltar ao período</button>
        </div>
      } @else {
        <app-select class="campo-select" rotulo="Período" [opcoes]="opcoes" [valor]="periodo()" (alterado)="escolherPeriodo($event)" />
      }

      <app-select class="campo-select" rotulo="Pagamento" [opcoes]="opcoesPagamento" [valor]="pagamento()" (alterado)="escolherPagamento($event)" />
      </div>
    </section>

    <section class="grade-duas">
      <app-tabela-admin [colunas]="colunas" [listaMobile]="true">
        @for (p of pedidosPaginados(); track p.id) {
          <tr>
            <td>{{ formatarData(p.data) }}</td>
            <td>{{ p.hora }}</td>
            <td>{{ p.pedido }}</td>
            <td>{{ p.origem }}</td>
            <td>{{ p.itens }}</td>
            <td><strong>{{ p.valor | currency: 'BRL' : 'symbol' : '1.2-2' }}</strong></td>
            <td><span class="selo {{ p.classe }}">{{ p.status }}</span></td>
          </tr>
        } @empty {
          <tr>
            <td colspan="7" class="vazio">Nenhum pedido neste período.</td>
          </tr>
        }
        @for (_ of linhasVazias(); track $index) {
          <tr class="linha-vazia" aria-hidden="true">
            <td colspan="6">&nbsp;</td>
            <td><span class="selo">Entregue</span></td>
          </tr>
        }

        <ul cartao-mobile class="lista-cartoes">
          @for (p of pedidosPaginados(); track p.id) {
            <li class="item-pedido">
              <div class="linha-topo">
                <strong>{{ p.pedido }}</strong>
                <span class="selo {{ p.classe }}">{{ p.status }}</span>
              </div>
              <span class="origem">{{ p.origem }}</span>
              <span class="itens">{{ p.itens }}</span>
              <div class="linha-base">
                <span>{{ formatarData(p.data) }} · {{ p.hora }}</span>
                <strong>{{ p.valor | currency: 'BRL' : 'symbol' : '1.2-2' }}</strong>
              </div>
            </li>
          } @empty {
            <li class="vazio">Nenhum pedido neste período.</li>
          }
        </ul>
      </app-tabela-admin>
      <div class="rodape-paginacao">
        <p class="rodape">Exibindo {{ pedidosPaginados().length }} de {{ pedidosFiltrados().length }} pedidos</p>
        <nav class="paginas" aria-label="Paginação">
          <button type="button" [disabled]="pagina() === 1" (click)="irPara(pagina() - 1)" aria-label="Página anterior">‹</button>
          @for (item of paginas(); track $index) {
            @if (item.numero === null) {
              <span class="reticencias">…</span>
            } @else {
              <button type="button" [class.ativa]="item.numero === pagina()" (click)="irPara(item.numero!)">{{ item.numero }}</button>
            }
          }
          <button type="button" [disabled]="pagina() === totalPaginas()" (click)="irPara(pagina() + 1)" aria-label="Próxima página">›</button>
        </nav>
      </div>
    </section>
  `,
  styleUrls: ['../shared/pagina-admin.scss', './pedidos.component.scss'],
  styles: [
    '.rodape-paginacao { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; } .rodape { margin: 0; font-size: 14px; color: #6b6b6b; } .paginas { display: flex; gap: 8px; } .paginas button { min-width: 34px; height: 34px; border: 1px solid #e0d8cb; border-radius: 8px; background: #fff; color: #2a2a2a; font-size: 14px; cursor: pointer; } .paginas button.ativa { border-color: #7a1b22; background: #7a1b22; color: #fff; } .paginas button:disabled { opacity: 0.4; cursor: default; } .paginas .reticencias { min-width: 34px; height: 34px; line-height: 34px; text-align: center; color: #6b6b6b; }',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PedidosComponent {
  private readonly http = inject(HttpClient);
  protected readonly pedidos = signal<Pedido[]>([]);

  constructor() {
    this.http
      .get<PedidoHistoricoApi[]>(`${environment.apiUrl}/pedidos/historico`)
      .pipe(takeUntilDestroyed())
      .subscribe((lista) => this.pedidos.set(lista.map(paraPedido)));
  }

  protected readonly opcoes = ROTULOS_OPCOES;
  protected readonly colunas = ['Data', 'Hora', 'Pedido', 'Origem', 'Itens', 'Valor', 'Status'];
  protected readonly periodo = signal<Periodo>('7dias');
  protected readonly opcoesPagamento = OPCOES_PAGAMENTO;
  protected readonly pagamento = signal<FiltroPagamento>('todos');
  protected readonly de = signal(isoDeDias(29));
  protected readonly ate = signal(isoDeDias(0));

  private readonly intervalo = computed<{ inicio: string; fim: string }>(() => {
    switch (this.periodo()) {
      case 'hoje':
        return { inicio: isoDeDias(0), fim: isoDeDias(0) };
      case 'ontem':
        return { inicio: isoDeDias(1), fim: isoDeDias(1) };
      case '7dias':
        return { inicio: isoDeDias(6), fim: isoDeDias(0) };
      case '30dias':
        return { inicio: isoDeDias(29), fim: isoDeDias(0) };
      case 'personalizado':
        return { inicio: this.de(), fim: this.ate() };
      default:
        return { inicio: '0000-00-00', fim: '9999-99-99' };
    }
  });

  protected readonly pedidosFiltrados = computed(() => {
    const { inicio, fim } = this.intervalo();
    const pagamento = this.pagamento();
    return this.pedidos().filter(
      (p) =>
        p.data >= inicio &&
        p.data <= fim &&
        (pagamento === 'todos' || (pagamento === 'pagos') === p.pago),
    );
  });

  protected readonly quantidade = computed(() => this.pedidosFiltrados().length);
  protected readonly total = computed(() => this.pedidosFiltrados().reduce((soma, p) => soma + p.valor, 0));

  protected readonly tamanhoPagina = 8;
  protected readonly pagina = signal(1);
  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.pedidosFiltrados().length / this.tamanhoPagina)),
  );
  protected readonly pedidosPaginados = computed(() => {
    const inicio = (this.pagina() - 1) * this.tamanhoPagina;
    return this.pedidosFiltrados().slice(inicio, inicio + this.tamanhoPagina);
  });

  /** No máximo 5 números de página; onde há páginas ocultas entram reticências (numero === null). */
  protected readonly paginas = computed<{ numero: number | null }[]>(() => {
    const total = this.totalPaginas();
    const atual = this.pagina();
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => ({ numero: i + 1 }));
    }
    const inicio = Math.max(2, atual - 1);
    const fim = Math.min(total - 1, atual + 1);
    const itens: { numero: number | null }[] = [{ numero: 1 }];
    if (inicio > 2) {
      itens.push({ numero: null });
    }
    for (let p = inicio; p <= fim; p++) {
      itens.push({ numero: p });
    }
    if (fim < total - 1) {
      itens.push({ numero: null });
    }
    itens.push({ numero: total });
    return itens;
  });

  /** Linhas em branco para a última página manter o mesmo tamanho das outras. */
  /** Na lista vazia a primeira linha é a mensagem, então sobram linhas em branco para completar a página. */
  protected readonly linhasVazias = computed(() =>
    Array.from({ length: this.tamanhoPagina - Math.max(1, this.pedidosPaginados().length) }, (_, i) => i),
  );

  protected irPara(numero: number): void {
    this.pagina.set(Math.min(Math.max(1, numero), this.totalPaginas()));
  }

  protected escolherPeriodo(valor: string): void {
    this.periodo.set(valor as Periodo);
    this.pagina.set(1);
  }

  protected escolherPagamento(valor: string): void {
    this.pagamento.set(valor as FiltroPagamento);
    this.pagina.set(1);
  }

  protected definirData(campo: 'de' | 'ate', evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (!valor) {
      return;
    }
    if (campo === 'de') {
      this.de.set(valor);
    } else {
      this.ate.set(valor);
    }
    this.periodo.set('personalizado');
  }

  protected formatarData(iso: string): string {
    const [, mes, dia] = iso.split('-');
    return `${dia}/${mes}`;
  }
}
