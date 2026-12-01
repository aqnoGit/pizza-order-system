import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { MoedaPipe } from '../../../shared/moeda.pipe';
import { EntregaParaSair, EntregasService, FormaPagamento } from './entregas.service';

const ROTULO_PAGAMENTO: Record<FormaPagamento, string> = {
  PIX: 'Pix',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
};

const INTERVALO_ATUALIZACAO_MS = 30000;

/** Pedidos prontos, separados em entregas e retiradas. O admin confirma aqui quando o pedido saiu. */
@Component({
  selector: 'app-entregas',
  imports: [CabecalhoPaginaComponent, ModalComponent, MoedaPipe, NgTemplateOutlet],
  template: `
    <app-cabecalho-pagina titulo="Entregas" />

    <section class="area">
      @if (carregando()) {
        <p class="aviso">Carregando pedidos...</p>
      } @else if (erro()) {
        <p class="aviso" role="alert">Não foi possível carregar os pedidos. A tela tenta de novo sozinha.</p>
      }

      <div class="colunas">
        <section class="coluna">
          <h2 class="titulo-coluna">Entregas <span class="contagem">{{ entregas().length }}</span></h2>
          <div class="lista">
            @for (pedido of entregas(); track pedido.id) {
              <ng-container [ngTemplateOutlet]="cartao" [ngTemplateOutletContext]="{ $implicit: pedido }" />
            } @empty {
              <p class="vazio">Nenhuma entrega pronta.</p>
            }
          </div>
        </section>

        <section class="coluna">
          <h2 class="titulo-coluna">Retiradas <span class="contagem">{{ retiradas().length }}</span></h2>
          <div class="lista">
            @for (pedido of retiradas(); track pedido.id) {
              <ng-container [ngTemplateOutlet]="cartao" [ngTemplateOutletContext]="{ $implicit: pedido }" />
            } @empty {
              <p class="vazio">Nenhuma retirada pronta.</p>
            }
          </div>
        </section>
      </div>
      <div class="espaco-final"></div>
    </section>

    <ng-template #cartao let-pedido>
      <article class="cartao">
        <header class="cartao-topo">
          <strong>{{ pedido.cliente ?? 'Cliente' }}</strong>
          <span class="total">{{ pedido.total | moeda }}</span>
        </header>

        @if (pedido.telefone) {
          <a class="telefone" [href]="'tel:' + pedido.telefone">{{ pedido.telefone }}</a>
        }
        @if (!pedido.retirada) {
          <p class="endereco">{{ pedido.endereco }}</p>
        }

        @if (pedido.pizzas.length > 0) {
          <h3>Pizzas</h3>
          <ul class="itens">
            @for (item of pedido.pizzas; track $index) {
              <li>
                <span>{{ item.descricao }}</span>
                @if (item.observacao) {
                  <small class="obs-item">Obs: {{ item.observacao }}</small>
                }
              </li>
            }
          </ul>
        }

        @if (pedido.outros.length > 0) {
          <h3>Bebidas e outros</h3>
          <ul class="itens">
            @for (item of pedido.outros; track $index) {
              <li>
                <span>{{ item.descricao }}</span>
                @if (item.observacao) {
                  <small class="obs-item">Obs: {{ item.observacao }}</small>
                }
              </li>
            }
          </ul>
        }

        <p class="pagamento">
          {{ rotulo(pedido.pagamento) }}{{ pedido.pagamento === 'DINHEIRO' ? ' · levar troco' : '' }}
        </p>
        @if (pedido.observacao) {
          <p class="observacao"><strong>Observação:</strong> {{ pedido.observacao }}</p>
        }

        <button type="button" class="concluir" (click)="abrirConfirmacao(pedido)">
          {{ pedido.retirada ? 'Retirado' : 'Entregue' }}
        </button>
      </article>
    </ng-template>

    @if (emConfirmacao(); as pedido) {
      <app-modal [titulo]="pedido.retirada ? 'Confirmar retirada' : 'Confirmar entrega'" (fechar)="fecharConfirmacao()">
        <div class="form-modal">
          <p class="texto-confirmacao">
            {{ pedido.cliente ?? 'Cliente' }} · {{ pedido.total | moeda }} · {{ rotulo(pedido.pagamento) }}
          </p>

          <label class="campo-rotulo" for="observacao-entrega">Observação</label>
          <textarea
            id="observacao-entrega"
            class="campo"
            rows="3"
            maxlength="200"
            placeholder="Ex.: deixado na portaria"
            [value]="observacao()"
            (input)="observacao.set($any($event.target).value)"
          ></textarea>

          <label class="marcar-pago">
            <input type="checkbox" [checked]="pago()" (change)="pago.set($any($event.target).checked)" />
            Pagamento recebido
          </label>

          @if (erroConfirmacao()) {
            <p class="erro" role="alert">{{ erroConfirmacao() }}</p>
          }

          <div class="acoes-modal">
            <button type="button" class="botao-secundario" (click)="fecharConfirmacao()">Cancelar</button>
            <button type="button" class="botao-confirmar" [disabled]="!pago() || confirmando()" (click)="confirmar(pedido)">
              {{ confirmando() ? 'Confirmando...' : pedido.retirada ? 'Confirmar retirada' : 'Confirmar entrega' }}
            </button>
          </div>
        </div>
      </app-modal>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
    }
    .area {
      display: flex;
      flex-direction: column;
      padding: 0 32px;
    }
    .aviso {
      color: #6b6b6b;
    }
    .colunas {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      align-items: start;
    }
    .titulo-coluna {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 10px;
      font-size: 16px;
      font-weight: 600;
    }
    .contagem {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      border-radius: 11px;
      background: var(--cor-marca, #a13337);
      color: #fff;
      font-size: 12px;
    }
    .lista {
      overflow: hidden;
      border-radius: 12px;
      background: #fff;
    }
    .vazio {
      margin: 0;
      padding: 16px;
      color: #6b6b6b;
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
    .telefone {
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
      display: grid;
      gap: 4px;
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 14px;
    }
    .itens li {
      display: grid;
      gap: 2px;
    }
    .obs-item {
      font-size: 13px;
      color: #6b6b6b;
    }
    .pagamento {
      margin: 6px 0 0;
      font-weight: 600;
    }
    .observacao {
      margin: 0;
      font-size: 14px;
    }
    .concluir {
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
    .espaco-final {
      flex: none;
      height: 32px;
    }
    .form-modal {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .texto-confirmacao {
      margin: 0;
      font-size: 15px;
      line-height: 1.5;
      color: #4a4a4a;
    }
    .campo-rotulo {
      font-size: 12px;
      color: #6b6b6b;
    }
    .campo {
      width: 100%;
      box-sizing: border-box;
      padding: 10px 12px;
      border: 1px solid #d9d0c2;
      border-radius: 8px;
      font: inherit;
      font-size: 16px;
      resize: vertical;
    }
    .marcar-pago {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 15px;
      cursor: pointer;
    }
    .marcar-pago input {
      width: 20px;
      height: 20px;
      accent-color: var(--cor-marca, #a13337);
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
    @media (max-width: 900px) {
      .colunas {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media (max-width: 767px) {
      .area {
        padding: 0 16px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntregasComponent implements OnInit {
  private readonly servico = inject(EntregasService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly todos = signal<EntregaParaSair[]>([]);
  protected readonly entregas = computed(() => this.todos().filter((pedido) => !pedido.retirada));
  protected readonly retiradas = computed(() => this.todos().filter((pedido) => pedido.retirada));
  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);

  protected readonly emConfirmacao = signal<EntregaParaSair | null>(null);
  protected readonly observacao = signal('');
  protected readonly pago = signal(false);
  protected readonly confirmando = signal(false);
  protected readonly erroConfirmacao = signal<string | null>(null);

  ngOnInit(): void {
    this.carregar();
    const relogio = setInterval(() => this.carregar(), INTERVALO_ATUALIZACAO_MS);
    this.destroyRef.onDestroy(() => clearInterval(relogio));
  }

  protected rotulo(pagamento: FormaPagamento): string {
    return ROTULO_PAGAMENTO[pagamento];
  }

  protected abrirConfirmacao(pedido: EntregaParaSair): void {
    this.observacao.set('');
    this.pago.set(false);
    this.erroConfirmacao.set(null);
    this.emConfirmacao.set(pedido);
  }

  protected fecharConfirmacao(): void {
    this.emConfirmacao.set(null);
  }

  protected confirmar(pedido: EntregaParaSair): void {
    this.confirmando.set(true);
    this.servico.marcarEntregue(pedido.id, this.observacao()).subscribe({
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
