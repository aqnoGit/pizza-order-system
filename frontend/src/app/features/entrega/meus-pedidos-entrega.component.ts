import { EsqueletoComponent } from '../../shared/esqueleto/esqueleto.component';
import { ROTAS } from '../../core/config/caminhos';
import { TituloPaginaComponent } from '../../shared/titulo-pagina/titulo-pagina.component';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { tap } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { PedidoEntrega, rotuloDoStatus } from './dados';
import { BotaoSacolaComponent } from './botao-sacola.component';
import { EntregaService } from './entrega.service';

@Component({
  selector: 'app-meus-pedidos-entrega',
  imports: [EsqueletoComponent, TituloPaginaComponent, MoedaPipe, RouterLink, BotaoSacolaComponent],
  host: { '[class.com-sacola]': 'servico.mostrarSacola()' },
  template: `
    <app-titulo-pagina [fixo]="true">Meus pedidos</app-titulo-pagina>

    @if (carregando()) {
      <app-esqueleto rotulo="Carregando seus pedidos" />
    } @else if (erro()) {
      <p class="aviso" role="alert">Não foi possível carregar seus pedidos.</p>
    } @else {
      <ul class="lista">
        @for (pedido of pedidos(); track pedido.id) {
          <li>
            <a class="pedido" [routerLink]="['/pedido', pedido.id]">
              <span class="texto">
                <strong>Pedido #{{ pedido.id.slice(-6).toUpperCase() }}</strong>
                <small>{{ quando(pedido.criadoEm) }}</small>
                <span class="status" [class.entregue]="pedido.status === 'ENTREGUE' || pedido.status === 'CANCELADO'">{{ rotuloDoStatus(pedido.status, pedido.retirada) }}</span>
              </span>
              <span class="total">{{ pedido.total | moeda }}</span>
            </a>
          </li>
        } @empty {
          <li class="aviso">Você ainda não fez nenhum pedido.</li>
        }
      </ul>
    }

    @if (servico.mostrarSacola()) {
      <app-botao-sacola />
    }
  `,
  styles: `
    /* Espaço para a barra da sacola não cobrir o último pedido. */
    :host(.com-sacola) {
      display: block;
      padding-bottom: 80px;
    }
    .aviso {
      color: #6b6b6b;
    }

    .lista {
      display: flex;
      flex-direction: column;
      margin: 0 0 20px;
      padding: 0;
      list-style: none;
    }
    .lista li + li {
      border-top: 1px solid #f0f0f0;
    }
    .pedido {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 4px;
      border-radius: 0;
      background: #fff;
      color: inherit;
      text-decoration: none;
    }
    .texto {
      display: grid;
      gap: 4px;
    }
    /* Mesmo padrão das listas do app: título na serifa da marca e detalhes discretos. */
    .texto strong {
      font-family: var(--fonte-titulo, serif);
      font-size: 17px;
      font-weight: 500;
      color: #2a2a2a;
    }
    .texto small {
      font-size: 13px;
      color: #6b6b6b;
    }
    .status {
      justify-self: start;
      font-size: 13px;
      font-weight: 600;
      color: var(--cor-marca, #5c1616);
    }
    .status.entregue {
      color: #8a8a8a;
    }
    .total {
      font-weight: 700;
      color: var(--cor-marca, #5c1616);
    }
    .voltar {
      display: block;
      text-align: center;
      color: var(--cor-marca, #5c1616);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeusPedidosEntregaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);

  /** Pedidos do cliente; sem cliente logado o recurso fica parado e a tela manda para o login. */
  private readonly recurso = rxResource({
    params: () => (this.servico.cliente() ? true : undefined),
    stream: () => this.servico.listarPedidos().pipe(tap((pedidos) => this.servico.pedidos.set(pedidos))),
  });
  protected readonly pedidos = computed<PedidoEntrega[]>(() => this.servico.pedidos() ?? []);
  /** Só na primeira vez: depois a lista guardada aparece na hora e é trocada quando a nova chega. */
  protected readonly carregando = computed(() => this.recurso.isLoading() && this.servico.pedidos() === null);
  protected readonly erro = computed(() => !!this.recurso.error() && !this.sessaoExpirada() && this.servico.pedidos() === null);
  private readonly sessaoExpirada = computed(() => (this.recurso.error() as HttpErrorResponse | undefined)?.status === 401);

  constructor() {
    effect(() => {
      if (!this.servico.cliente() || this.sessaoExpirada()) {
        this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.pedidos } });
      }
    });
  }

  protected readonly rotuloDoStatus = rotuloDoStatus;

  protected quando(criadoEm: string): string {
    const texto = /[zZ]|[+-]\d{2}:\d{2}$/.test(criadoEm) ? criadoEm : criadoEm.replace(/(\.\d{3})\d+/, '$1') + 'Z';
    const data = new Date(texto);
    return Number.isNaN(data.getTime())
      ? ''
      : data.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
}
