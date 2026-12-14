import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { CabecalhoPaginaComponent } from '../../shared/admin-ui/cabecalho-pagina.component';
import { ModalComponent } from '../../shared/admin-ui/modal.component';
import { CampoObservacaoComponent } from '../../shared/campo-observacao/campo-observacao.component';
import { SimNaoComponent } from '../../shared/sim-nao/sim-nao.component';
import { CartaoPedidoComponent } from './cartao-pedido.component';
import { ColunaPedidosComponent } from './coluna-pedidos.component';
import { ROTULO_PAGAMENTO } from '../entrega/dados';
import { EntregaParaSair, EntregasService, FormaPagamento, descreverPizzas } from './entregas.service';
import { PagamentosPendentesComponent } from './pagamentos-pendentes.component';
import { QuadroPedidosComponent } from './quadro-pedidos.component';
import { TemposDeliveryComponent } from './tempos-delivery.component';

const INTERVALO_ATUALIZACAO_MS = 30000;

@Component({
  selector: 'app-entregas',
  imports: [
    CabecalhoPaginaComponent,
    CartaoPedidoComponent,
    ColunaPedidosComponent,
    ModalComponent,
    CampoObservacaoComponent,
    SimNaoComponent,
    NgTemplateOutlet,
    PagamentosPendentesComponent,
    QuadroPedidosComponent,
    TemposDeliveryComponent,
  ],
  template: `
    <app-cabecalho-pagina titulo="Gerenciador de delivery" subtitulo="Confirme pagamentos, entregas e retiradas">
      @if (ehAdmin) {
        <app-tempos-delivery />
      }
    </app-cabecalho-pagina>

    <section class="area">
      @if (carregando()) {
        <p class="aviso">Carregando pedidos...</p>
      } @else if (erro()) {
        <p class="aviso" role="alert">Não foi possível carregar os pedidos. A tela tenta de novo sozinha.</p>
      }

      <div class="paineis">
        <app-pagamentos-pendentes />
        <app-quadro-pedidos titulo="Entregas e retiradas">
          <app-coluna-pedidos titulo="Entregas" [quantidade]="entregas().length">
            @for (pedido of entregas(); track pedido.id) {
              <ng-container [ngTemplateOutlet]="cartao" [ngTemplateOutletContext]="{ $implicit: pedido }" />
            }
          </app-coluna-pedidos>
          <app-coluna-pedidos titulo="Retiradas" [quantidade]="retiradas().length">
            @for (pedido of retiradas(); track pedido.id) {
              <ng-container [ngTemplateOutlet]="cartao" [ngTemplateOutletContext]="{ $implicit: pedido }" />
            }
          </app-coluna-pedidos>
        </app-quadro-pedidos>
      </div>
    </section>

    <ng-template #cartao let-pedido>
      <app-cartao-pedido
        [id]="pedido.id"
        [cliente]="pedido.cliente"
        [telefone]="pedido.telefone"
        [total]="pedido.total"
        [endereco]="pedido.endereco"
        [itens]="itensSemBebida(pedido)"
        [bebidas]="bebidas(pedido)"
        [cobranca]="cobranca(pedido)"
        [trocoPara]="pedido.trocoPara"
        [notaInterna]="pedido.observacaoPagamento"
        [desde]="pedido.prontoEm"
        [observacao]="pedido.observacao"
      >
        <button type="button" class="acao contorno" (click)="abrirConfirmacao(pedido)">
          {{ pedido.retirada ? 'Retirado' : 'Entregue' }}
        </button>
      </app-cartao-pedido>
    </ng-template>

    @if (emConfirmacao(); as pedido) {
      <app-modal
        [titulo]="pedido.retirada ? 'Confirmar retirada do pedido?' : 'Confirmar entrega do pedido?'"
        [contexto]="contextoDe(pedido.id, pedido.cliente)"
        [pergunta]="true"
        (fechar)="fecharConfirmacao()"
      >
        <div class="form-modal">
          @if (cobraNaEntrega(pedido)) {
            <p class="pergunta">Pagamento recebido?</p>
            <app-sim-nao rotulo="Pagamento recebido?" [icones]="true" [(resposta)]="pago" />
          }

          <app-campo-observacao [linhas]="2" [(valor)]="observacao" />

          @if (erroConfirmacao()) {
            <p class="erro" role="alert">{{ erroConfirmacao() }}</p>
          }

          <div class="acoes-modal">
            <button type="button" class="botao-secundario" (click)="fecharConfirmacao()">Cancelar</button>
            <button type="button" class="botao-confirmar" [disabled]="pago() === null || confirmando()" (click)="confirmar(pedido)">
              {{ confirmando() ? 'Confirmando...' : 'Confirmar' }}
            </button>
          </div>
        </div>
      </app-modal>
    }
  `,
  styles: `
    /* Controle de tempo centralizado na vertical com o título. */
    app-cabecalho-pagina {
      align-items: center;
    }
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    .area {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
      padding: 0 32px 32px;
    }
    .aviso {
      color: #6b6b6b;
    }
    .paineis {
      display: grid;
      flex: 1;
      grid-template-rows: minmax(0, 1fr);
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      min-height: 0;
    }
    .paineis > * {
      overflow: hidden;
      border-radius: 12px;
      background: #fff;
    }
    .form-modal {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .pergunta {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: #2a2a2a;
    }
    .erro {
      margin: 0;
      color: var(--cor-marca, #a13337);
      font-weight: 600;
    }
    .acoes-modal {
      display: flex;
      gap: 10px;
      margin-top: 8px;
    }
    .acoes-modal button {
      flex: 1;
    }
    .botao-secundario {
      height: 48px;
      padding: 0 22px;
      border: 1px solid #d9d0c2;
      border-radius: 8px;
      background: #fff;
      color: #2a2a2a;
      font: inherit;
      font-size: 14px;
      cursor: pointer;
    }
    .botao-confirmar {
      height: 48px;
      border: none;
      border-radius: 10px;
      background: var(--cor-marca, #a13337);
      color: #fff;
      font: inherit;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
    }
    .botao-confirmar:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    @media (max-width: 1100px) {
      :host,
      .area,
      .paineis {
        flex: none;
        min-height: auto;
      }
      .paineis {
        grid-template-rows: auto;
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media (max-width: 767px) {
      app-cabecalho-pagina {
        flex-direction: column;
        align-items: stretch;
        padding: 20px 16px 16px;
      }
      .area {
        padding: 0 16px 24px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntregasComponent implements OnInit {
  private readonly servico = inject(EntregasService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly ehAdmin = inject(AuthService).perfilAtual() === 'ADMIN';
  private readonly todos = signal<EntregaParaSair[]>([]);
  protected readonly entregas = computed(() => this.todos().filter((pedido) => !pedido.retirada));
  protected readonly retiradas = computed(() => this.todos().filter((pedido) => pedido.retirada));
  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);

  protected readonly emConfirmacao = signal<EntregaParaSair | null>(null);
  protected readonly observacao = signal('');
  protected readonly pago = signal<boolean | null>(null);
  protected readonly confirmando = signal(false);
  protected readonly erroConfirmacao = signal<string | null>(null);

  ngOnInit(): void {
    this.carregar();
    const relogio = setInterval(() => this.carregar(), INTERVALO_ATUALIZACAO_MS);
    this.destroyRef.onDestroy(() => clearInterval(relogio));
  }

  /** Para quem leva o pedido: "Pago" ou o que cobrar. Pix é pago no ato do pedido, nunca na entrega. */
  protected cobranca(pedido: EntregaParaSair): { pago: boolean; texto: string } {
    if (pedido.pago || pedido.pagamento === 'PIX') {
      return { pago: true, texto: 'Pago' };
    }
    if (pedido.cartaoNaEntrega) {
      return { pago: false, texto: 'Cobrar · Maquininha' };
    }
    const forma = pedido.pagamento && pedido.pagamento !== 'EM_ABERTO' ? ` · ${this.rotulo(pedido.pagamento)}` : '';
    return { pago: false, texto: `Cobrar${forma}` };
  }

  /** Dinheiro e cartão na maquininha são recebidos por quem entrega: pergunta se recebeu. */
  protected cobraNaEntrega(pedido: EntregaParaSair): boolean {
    return pedido.pagamento === 'DINHEIRO' || !!pedido.cartaoNaEntrega;
  }

  protected rotulo(pagamento: FormaPagamento): string {
    return ROTULO_PAGAMENTO[pagamento];
  }

  protected itensSemBebida(pedido: EntregaParaSair): string[] {
    return [
      ...descreverPizzas(pedido.pizzasMedias, pedido.pizzasGrandes),
      ...pedido.outros.filter((item) => !item.bebida).map((item) => item.descricao),
    ];
  }

  protected bebidas(pedido: EntregaParaSair): string[] {
    return pedido.outros.filter((item) => item.bebida).map((item) => item.descricao);
  }

  /** Selo do modal: "#029C22 • Carlos Pereira". */
  protected contextoDe(id: string, cliente: string | null): string {
    const numero = `#${id.slice(-6).toUpperCase()}`;
    return cliente ? `${numero} • ${cliente}` : numero;
  }

  protected abrirConfirmacao(pedido: EntregaParaSair): void {
    this.observacao.set('');
    this.pago.set(this.cobraNaEntrega(pedido) ? null : true);
    this.erroConfirmacao.set(null);
    this.emConfirmacao.set(pedido);
  }

  protected fecharConfirmacao(): void {
    this.emConfirmacao.set(null);
  }

  protected confirmar(pedido: EntregaParaSair): void {
    this.confirmando.set(true);
    this.servico.marcarEntregue(pedido.id, this.observacao(), this.pago() === true).subscribe({
      next: () => {
        this.confirmando.set(false);
        this.emConfirmacao.set(null);
        this.todos.update((lista) => lista.filter((item) => item.id !== pedido.id));
      },
      error: (erro: HttpErrorResponse) => {
        this.confirmando.set(false);
        this.erroConfirmacao.set(
          erro.status === 400 ? 'A observação está longa demais.' : 'Não foi possível confirmar. Tente de novo.',
        );
      },
    });
  }

  private carregar(): void {
    this.servico.listarParaSair().subscribe({
      next: (lista) => {
        this.todos.set(lista);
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
