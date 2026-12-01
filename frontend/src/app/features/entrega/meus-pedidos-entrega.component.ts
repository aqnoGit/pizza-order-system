import { ROTAS } from '../../core/config/caminhos';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { ETAPAS_STATUS, PedidoEntrega, StatusEntrega } from './dados';
import { EntregaService } from './entrega.service';

@Component({
  selector: 'app-meus-pedidos-entrega',
  imports: [MoedaPipe, RouterLink],
  template: `
    <h1 class="titulo">Meus pedidos</h1>

    @if (carregando()) {
      <p class="aviso">Carregando seus pedidos...</p>
    } @else if (erro()) {
      <p class="aviso" role="alert">Não foi possível carregar seus pedidos.</p>
    } @else {
      <ul class="lista">
        @for (pedido of pedidos(); track pedido.id) {
          <li>
            <a class="pedido" [routerLink]="['/entrega/pedido', pedido.id]">
              <span class="texto">
                <strong>Pedido #{{ pedido.id.slice(-6) }}</strong>
                <small>{{ quando(pedido.criadoEm) }}</small>
                <span class="status" [class.entregue]="pedido.status === 'ENTREGUE'">{{ rotuloStatus(pedido.status) }}</span>
              </span>
              <span class="total">{{ pedido.total | moeda }}</span>
            </a>
          </li>
        } @empty {
          <li class="aviso">Você ainda não fez nenhum pedido.</li>
        }
      </ul>
    }
  `,
  styles: `
    .titulo {
      margin: 8px 0 16px;
      font-family: var(--fonte-titulo, serif);
      font-size: 30px;
      font-weight: 400;
    }
    .aviso {
      color: #6b6b6b;
    }
    .lista {
      display: grid;
      gap: 10px;
      margin: 0 0 20px;
      padding: 0;
      list-style: none;
    }
    .pedido {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px;
      border: 1px solid #ece6da;
      border-radius: 12px;
      background: #fff;
      color: inherit;
      text-decoration: none;
    }
    .texto {
      display: grid;
      gap: 4px;
    }
    .texto small {
      color: #8a8a8a;
    }
    .status {
      justify-self: start;
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--cor-marca, #a13337);
      color: #fff;
      font-size: 12px;
      font-weight: 700;
    }
    .status.entregue {
      background: #ece6da;
      color: #6b6b6b;
    }
    .total {
      font-weight: 700;
      color: var(--cor-marca, #a13337);
    }
    .voltar {
      display: block;
      text-align: center;
      color: var(--cor-marca, #a13337);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeusPedidosEntregaComponent {
  private readonly servico = inject(EntregaService);
  private readonly router = inject(Router);

  protected readonly pedidos = signal<PedidoEntrega[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);

  constructor() {
    if (!this.servico.cliente()) {
      this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.pedidos } });
      return;
    }
    this.servico.listarPedidos().subscribe({
      next: (pedidos) => {
        this.pedidos.set(pedidos);
        this.carregando.set(false);
      },
      error: (erro: HttpErrorResponse) => {
        this.carregando.set(false);
        if (erro.status === 401) {
          this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.pedidos } });
          return;
        }
        this.erro.set(true);
      },
    });
  }

  protected rotuloStatus(status: StatusEntrega): string {
    return ETAPAS_STATUS.find((etapa) => etapa.status === status)?.rotulo ?? status;
  }

  protected quando(criadoEm: string): string {
    const texto = /[zZ]|[+-]\d{2}:\d{2}$/.test(criadoEm) ? criadoEm : criadoEm.replace(/(\.\d{3})\d+/, '$1') + 'Z';
    const data = new Date(texto);
    return Number.isNaN(data.getTime())
      ? ''
      : data.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
}
