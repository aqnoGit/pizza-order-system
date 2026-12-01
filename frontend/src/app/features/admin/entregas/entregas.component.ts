import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { MoedaPipe } from '../../../shared/moeda.pipe';
import { EntregaParaSair, EntregasService, FormaPagamento } from './entregas.service';

const ROTULO_PAGAMENTO: Record<FormaPagamento, string> = {
  PIX: 'Pix',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
};

const INTERVALO_ATUALIZACAO_MS = 30000;

/** Entregas prontas para sair. O admin confirma aqui quando a entrega foi feita. */
@Component({
  selector: 'app-entregas',
  imports: [CabecalhoPaginaComponent, MoedaPipe],
  template: `
    <app-cabecalho-pagina titulo="Entregas" />

    <section class="area">

    @if (carregando()) {
      <p class="aviso">Carregando entregas...</p>
    } @else if (erro()) {
      <p class="aviso" role="alert">Não foi possível carregar as entregas. A tela tenta de novo sozinha.</p>
    }

    <div class="lista">
      @for (entrega of entregas(); track entrega.id) {
        <article class="cartao">
          <header class="cartao-topo">
            <strong>{{ entrega.cliente ?? 'Cliente' }}</strong>
            <span class="total">{{ entrega.total | moeda }}</span>
          </header>

          @if (entrega.telefone) {
            <a class="linha" [href]="'tel:' + entrega.telefone">{{ entrega.telefone }}</a>
          }

          <p class="endereco">{{ entrega.endereco }}</p>

          @if (entrega.pizzas.length > 0) {
            <h3>Pizzas</h3>
            <ul class="itens">
              @for (texto of entrega.pizzas; track $index) {
                <li>{{ texto }}</li>
              }
            </ul>
          }

          @if (entrega.outros.length > 0) {
            <h3>Bebidas e outros</h3>
            <ul class="itens">
              @for (texto of entrega.outros; track $index) {
                <li>{{ texto }}</li>
              }
            </ul>
          }

          <p class="pagamento">
            {{ rotulo(entrega.pagamento) }}{{ entrega.pagamento === 'DINHEIRO' ? ' · levar troco' : '' }}
          </p>
          @if (entrega.observacao) {
            <p class="observacao"><strong>Observação:</strong> {{ entrega.observacao }}</p>
          }

          <button type="button" class="entregue" [disabled]="confirmando() === entrega.id" (click)="confirmar(entrega)">
            {{ confirmando() === entrega.id ? 'Confirmando...' : 'Entregue' }}
          </button>
        </article>
      } @empty {
        @if (!carregando() && !erro()) {
          <p class="aviso">Nenhuma entrega pronta no momento.</p>
        }
      }
    </div>
    </section>
  `,
  styles: `
    .area {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
      padding: 0 32px 24px;
    }
    @media (max-width: 767px) {
      .area {
        padding: 0 16px 24px;
      }
      .cartao {
        padding: 14px 16px;
      }
    }
    .aviso {
      color: #6b6b6b;
    }
    .lista {
      overflow: hidden;
      margin-bottom: 32px;
      border-radius: 12px;
      background: #fff;
    }
    .cartao {
      display: grid;
      gap: 6px;
      padding: 14px 16px;
      border-bottom: 1px solid var(--cor-borda, #e5e1dc);
    }
    .cartao:last-child {
      border-bottom: none;
    }
    .cartao-topo {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .total {
      color: var(--cor-marca, #a13337);
      font-weight: 700;
    }
    .linha {
      color: var(--cor-marca, #a13337);
      font-weight: 600;
      text-decoration: none;
    }
    .endereco {
      margin: 0;
      font-weight: 600;
    }
    h3 {
      margin: 6px 0 0;
      font-size: 11px;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    .itens {
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 14px;
    }
    .itens li {
      padding: 2px 0;
    }
    .pagamento {
      margin: 6px 0 0;
      font-weight: 600;
    }
    .observacao {
      margin: 0;
      font-size: 14px;
    }
    .entregue {
      height: 44px;
      margin-top: 6px;
      border: none;
      border-radius: 10px;
      background: var(--cor-marca, #a13337);
      color: #fff;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .entregue:disabled {
      opacity: 0.6;
      cursor: default;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntregasComponent implements OnInit {
  private readonly servico = inject(EntregasService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly entregas = signal<EntregaParaSair[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);
  protected readonly confirmando = signal<string | null>(null);

  ngOnInit(): void {
    this.carregar();
    const relogio = setInterval(() => this.carregar(), INTERVALO_ATUALIZACAO_MS);
    this.destroyRef.onDestroy(() => clearInterval(relogio));
  }

  protected rotulo(pagamento: FormaPagamento): string {
    return ROTULO_PAGAMENTO[pagamento];
  }

  protected confirmar(entrega: EntregaParaSair): void {
    this.confirmando.set(entrega.id);
    this.servico.marcarEntregue(entrega.id).subscribe({
      next: () => {
        this.confirmando.set(null);
        this.entregas.update((lista) => lista.filter((item) => item.id !== entrega.id));
      },
      error: (erro: HttpErrorResponse) => {
        this.confirmando.set(null);
        this.erro.set(erro.status !== 401);
      },
    });
  }

  private carregar(): void {
    this.servico.listarParaSair().subscribe({
      next: (lista) => {
        this.entregas.set(lista);
        this.erro.set(false);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }
}
