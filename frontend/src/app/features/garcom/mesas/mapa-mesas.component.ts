import { ROTAS } from '../../../core/config/caminhos';
import { AvisosPushService } from '../../../core/notificacoes/avisos-push.service';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideConciergeBell } from '@ng-icons/lucide';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PedidoPronto, PedidosProntosService } from '../../../core/notificacoes/pedidos-prontos.service';
import { CabecalhoInternoComponent } from '../../../shared/cabecalho-interno/cabecalho-interno.component';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { ComandaService } from '../comanda/comanda.service';
import { PedidoService } from '../comanda/pedido.service';
import { Mesa } from './mesa';
import { MesaCardComponent } from './mesa-card.component';
import { MesasService } from './mesas.service';

export const MENSAGEM_ERRO_MESAS = 'Não foi possível carregar as mesas. Tente novamente.';
export const MENSAGEM_ERRO_ABRIR_COMANDA = 'Não foi possível abrir a comanda. Tente novamente.';

type FiltroMesas = 'todas' | 'ocupadas' | 'livres';

interface EstadoMapa {
  carregando: boolean;
  mesas: Mesa[];
  erro: string | null;
}

@Component({
  selector: 'app-mapa-mesas',
  imports: [CabecalhoInternoComponent, MesaCardComponent, NgIcon],
  viewProviders: [provideIcons({ lucideConciergeBell })],
  templateUrl: './mapa-mesas.component.html',
  styleUrl: './mapa-mesas.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapaMesasComponent {
  private readonly mesasService = inject(MesasService);
  private readonly comandaService = inject(ComandaService);
  private readonly router = inject(Router);
  private readonly snackbar = inject(SnackbarService);
  private readonly pedidosProntos = inject(PedidosProntosService);
  private readonly pedidoService = inject(PedidoService);

  protected readonly prontos = signal<PedidoPronto[]>([]);
  protected readonly listaAberta = signal(false);

  protected readonly abrindo = signal(false);
  /** Mesa livre esperando confirmação para abrir a comanda (evita abrir sem querer). */
  protected readonly mesaParaAbrir = signal<Mesa | null>(null);
  protected readonly erroAbrir = signal<string | null>(null);

  private readonly atualizar = new BehaviorSubject<void>(undefined);

  /** Ferramentas de administração só valem dentro da área do admin (/admin/garcom). */
  protected readonly ehAdmin =
    inject(AuthService).perfilAtual() === 'ADMIN' && this.router.url.startsWith(ROTAS.admin);

  protected readonly estado = toSignal(
    this.atualizar.pipe(
      switchMap(() =>
        this.mesasService.listar().pipe(
          map((mesas): EstadoMapa => ({ carregando: false, mesas, erro: null })),
          catchError(() => {
            this.snackbar.mostrar(MENSAGEM_ERRO_MESAS);
            return of<EstadoMapa>({ carregando: false, mesas: [], erro: MENSAGEM_ERRO_MESAS });
          }),
          startWith<EstadoMapa>({ carregando: true, mesas: [], erro: null }),
        ),
      ),
    ),
    { requireSync: true },
  );

  protected alternarAtiva(mesa: Mesa): void {
    this.mesasService.alterarAtiva(mesa.id, mesa.ativa === false).subscribe({
      next: () => this.atualizar.next(),
      error: () => this.snackbar.mostrar('Não foi possível alterar a mesa. Tente novamente.'),
    });
  }

  private readonly auth = inject(AuthService);

  private readonly avisos = inject(AvisosPushService);
  protected readonly nomeUsuario = this.auth.nomeAtual();
  protected readonly dataHoje = (() => {
    const agora = new Date();
    const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const dia = String(agora.getDate()).padStart(2, '0');
    const hora = String(agora.getHours()).padStart(2, '0');
    const minuto = String(agora.getMinutes()).padStart(2, '0');
    return `${dia} ${meses[agora.getMonth()]} · ${hora}:${minuto}`;
  })();

  protected sair(): void {
    void this.avisos.desativar();
    this.auth.sair();
    void this.router.navigateByUrl(ROTAS.login);
  }

  protected adicionarMesa(): void {
    const proximoNumero = this.estado().mesas.reduce((maior, mesa) => Math.max(maior, mesa.numero), 0) + 1;
    this.erroAbrir.set(null);
    this.mesasService.criar(proximoNumero).subscribe({
      next: () => this.atualizar.next(),
      error: () => this.snackbar.mostrar('Não foi possível adicionar a mesa. Tente novamente.'),
    });
  }

  protected readonly mesasOcupadas = computed(() => this.estado().mesas.filter((m) => m.status === 'OCUPADA').length);

  protected readonly opcoesFiltro: { valor: FiltroMesas; rotulo: string }[] = [
    { valor: 'todas', rotulo: 'Todas' },
    { valor: 'ocupadas', rotulo: 'Ocupadas' },
    { valor: 'livres', rotulo: 'Livres' },
  ];
  protected readonly filtro = signal<FiltroMesas>('todas');
  protected readonly mesasFiltradas = computed(() => {
    const mesas = this.estado().mesas;
    switch (this.filtro()) {
      case 'ocupadas':
        return mesas.filter((m) => m.status === 'OCUPADA');
      case 'livres':
        return mesas.filter((m) => m.status === 'LIVRE');
      default:
        return mesas;
    }
  });

  constructor() {
    this.pedidoService
      .listarProntos()
      .pipe(takeUntilDestroyed())
      .subscribe((lista) => this.prontos.set(lista));
    this.pedidosProntos
      .escutar()
      .pipe(takeUntilDestroyed())
      .subscribe((pedido) => {
        this.receberPronto(pedido);
      });
  }

  private receberPronto(pedido: PedidoPronto): void {
    this.prontos.update((lista) => [pedido, ...lista.filter((p) => p.pedidoId !== pedido.pedidoId)]);
  }

  /** Na lista de prontos mostra só as pizzas; pedido sem pizza mostra a descrição inteira. */
  protected somentePizzas(descricao: string): string {
    const pizzas = descricao.split(', ').filter((item) => item.includes('Pizza'));
    return pizzas.length > 0 ? pizzas.join(', ') : descricao;
  }

  protected rotuloMesa(numero: number): string {
    return `Mesa ${numero < 10 ? '0' + numero : numero}`;
  }


  protected abrirLista(): void {
    this.listaAberta.set(true);
  }

  protected fecharLista(): void {
    this.listaAberta.set(false);
  }

  protected marcarEntregue(pedido: PedidoPronto): void {
    this.pedidoService.marcarEntregue(pedido.pedidoId).subscribe({
      next: () => this.prontos.update((lista) => lista.filter((p) => p.pedidoId !== pedido.pedidoId)),
      error: () => this.snackbar.mostrar('Não foi possível marcar como entregue. Tente novamente.'),
    });
  }

  protected marcarTodosEntregues(): void {
    const pedidos = this.prontos();
    if (pedidos.length === 0) {
      return;
    }
    forkJoin(pedidos.map((pedido) => this.pedidoService.marcarEntregue(pedido.pedidoId))).subscribe({
      next: () => this.prontos.set([]),
      error: () => this.snackbar.mostrar('Não foi possível marcar todos como entregues. Tente novamente.'),
    });
  }

  protected selecionarMesa(mesa: Mesa): void {
    this.erroAbrir.set(null);
    if (mesa.status === 'OCUPADA') {
      this.irParaComanda(mesa);
      return;
    }
    this.mesaParaAbrir.set(mesa);
  }

  protected cancelarAbertura(): void {
    this.mesaParaAbrir.set(null);
  }

  protected confirmarAbertura(): void {
    const mesa = this.mesaParaAbrir();
    if (!mesa) {
      return;
    }
    this.mesaParaAbrir.set(null);
    this.abrindo.set(true);
    this.comandaService.criar(mesa.id).subscribe({
      next: () => this.irParaComanda(mesa),
      error: () => {
        this.abrindo.set(false);
        this.snackbar.mostrar(MENSAGEM_ERRO_ABRIR_COMANDA);
      },
    });
  }

  private irParaComanda(mesa: Mesa): void {
    const base = this.router.url.startsWith(ROTAS.admin) ? ROTAS.admin + '/garcom' : '/garcom';
    this.router.navigate([base, 'mesas', mesa.id, 'comanda']);
  }
}
