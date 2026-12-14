import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { liberarAlertaPronto, tocarPagamentoAtrasado, tocarPagamentoNovo } from '../../core/notificacoes/alerta-pronto';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { nomeDoItem } from '../../shared/util/texto';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { ModalComponent } from '../../shared/admin-ui/modal.component';
import { CampoObservacaoComponent } from '../../shared/campo-observacao/campo-observacao.component';
import { IconeWhatsappComponent } from '../../shared/icone-whatsapp/icone-whatsapp.component';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';
import {
  linkConversaWhatsApp,
  textoCobrancaWhatsApp,
  textoConfirmacaoWhatsApp,
  textoLinkPagamentoWhatsApp,
} from '../entrega/whatsapp';
import { AvisosPagamento, ESPERA_MAXIMA_MIN, pagamentoAtrasado } from './avisos-pagamento';
import { CartaoPedidoComponent } from './cartao-pedido.component';
import { ColunaPedidosComponent } from './coluna-pedidos.component';
import { ROTULO_PAGAMENTO } from '../entrega/dados';
import { EntregasService, PagamentoPendente, descreverPizzas } from './entregas.service';
import { QuadroPedidosComponent } from './quadro-pedidos.component';

const INTERVALO_ATUALIZACAO_MS = 10000;
const JA_RESOLVIDO = 'Este pedido já foi confirmado ou cancelado em outra tela.';

@Component({
  selector: 'app-pagamentos-pendentes',
  imports: [
    CampoObservacaoComponent,
    CartaoPedidoComponent,
    ColunaPedidosComponent,
    IconeWhatsappComponent,
    ModalComponent,
    NgIcon,
    NgTemplateOutlet,
    QuadroPedidosComponent,
  ],
  viewProviders: [provideIcons({ lucideTriangleAlert })],
  template: `
    <app-quadro-pedidos titulo="Pagamentos">
      <app-coluna-pedidos titulo="Aguardando confirmação" [quantidade]="aguardando().length">
        @for (pagamento of aguardando(); track pagamento.pedido.id) {
          <ng-container [ngTemplateOutlet]="cartao" [ngTemplateOutletContext]="{ $implicit: pagamento }" />
        }
      </app-coluna-pedidos>
      <app-coluna-pedidos titulo="Pagos" [quantidade]="confirmados().length">
        @for (pagamento of confirmados(); track pagamento.pedido.id) {
          <ng-container [ngTemplateOutlet]="cartao" [ngTemplateOutletContext]="{ $implicit: pagamento }" />
        }
      </app-coluna-pedidos>
    </app-quadro-pedidos>

    <ng-template #cartao let-pagamento>
      <app-cartao-pedido
        [id]="pagamento.pedido.id"
        [cliente]="pagamento.cliente"
        [telefone]="pagamento.telefone"
        [total]="pagamento.pedido.total"
        [endereco]="pagamento.pedido.endereco"
        [itens]="itens(pagamento)"
        [pagamento]="rotulo(pagamento)"
        [notaInterna]="pagamento.observacaoPagamento"
        [desde]="pagamento.pedido.pagamentoConfirmadoEm ?? pagamento.pedido.criadoEm"
        [observacao]="pagamento.pedido.observacao"
        [acoesEmbaixo]="!pagamento.pago"
        [alertaMin]="pagamento.pago ? 20 : ESPERA_MAXIMA_MIN"
      >
        @if (!pagamento.pago) {
          <button type="button" class="acao discreta" (click)="abrirCancelamento(pagamento)">Cancelar</button>
          @if (atrasados().has(pagamento.pedido.id) && conversaDeCobranca(pagamento); as link) {
            <a class="acao secundaria" [href]="link" target="_blank" rel="noopener" title="Avisar cliente no WhatsApp" aria-label="Avisar cliente no WhatsApp">
              <ng-icon name="lucideTriangleAlert" size="17" />
            </a>
          }
          @if (pagamento.pedido.pagamento === 'CARTAO') {
            @if (conversaComLink(pagamento); as link) {
              <a class="acao secundaria" [href]="link" target="_blank" rel="noopener">
                <app-icone-whatsapp />
                Enviar link
              </a>
            } @else {
              <p class="sem-telefone">Telefone do cliente inválido para o WhatsApp.</p>
            }
          }
          <button type="button" class="acao" (click)="abrir(pagamento)">Confirmar</button>
        } @else if (conversaDeConfirmacao(pagamento); as link) {
          <a class="acao contorno" [href]="link" target="_blank" rel="noopener" (click)="registrarEnvio(pagamento)">
            <app-icone-whatsapp />
            Enviar confirmação
          </a>
        } @else {
          <p class="sem-telefone">Telefone do cliente inválido para o WhatsApp.</p>
        }
      </app-cartao-pedido>
    </ng-template>

    @if (emConfirmacao(); as pagamento) {
      <app-modal
        titulo="Confirmar pagamento e enviar para cozinha?"
        [contexto]="'#' + numero(pagamento) + (pagamento.cliente ? ' • ' + pagamento.cliente : '')"
        [pergunta]="true"
        (fechar)="fechar()"
      >
        <div class="conteudo-modal">
          <app-campo-observacao [linhas]="2" [(valor)]="observacao" />
          @if (erro()) {
            <p class="erro" role="alert">{{ erro() }}</p>
          }
          <div class="acoes-modal">
            <button type="button" class="secundario" (click)="fechar()">Cancelar</button>
            <button type="button" class="principal" [disabled]="confirmando()" (click)="confirmar(pagamento)">
              {{ confirmando() ? 'Confirmando...' : 'Confirmar' }}
            </button>
          </div>
        </div>
      </app-modal>
    }

    @if (emCancelamento(); as pagamento) {
      <app-modal [titulo]="'Você tem certeza que deseja cancelar o pedido #' + numero(pagamento) + '?'" [aviso]="true" (fechar)="fechar()">
        <div class="conteudo-modal">
          @if (erro()) {
            <p class="erro" role="alert">{{ erro() }}</p>
          }
          <div class="acoes-modal">
            <button type="button" class="secundario" (click)="fechar()">Voltar</button>
            <button type="button" class="principal" [disabled]="cancelando()" (click)="cancelar(pagamento)">
              {{ cancelando() ? 'Cancelando...' : 'Sim' }}
            </button>
          </div>
        </div>
      </app-modal>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }
    .sem-telefone {
      margin: 0;
      font-size: 14px;
      color: #6b6b6b;
    }
    .conteudo-modal {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .conteudo-modal p {
      margin: 0;
      line-height: 1.5;
      color: #4a4a4a;
    }
    .conteudo-modal .erro {
      font-weight: 600;
      color: var(--cor-marca, #a13337);
    }
    .acoes-modal {
      display: flex;
      gap: 10px;
      margin-top: 8px;
    }
    .acoes-modal button {
      flex: 1;
      height: 48px;
      border-radius: 10px;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .secundario {
      border: 1px solid #d9d0c2;
      background: #fff;
      color: #2a2a2a;
    }
    .principal {
      border: none;
      background: var(--cor-marca, #a13337);
      color: #fff;
    }
    .principal:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagamentosPendentesComponent implements OnInit {
  private readonly servico = inject(EntregasService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly snackbar = inject(SnackbarService);
  private readonly avisos = new AvisosPagamento();
  private readonly nomes = signal(new Map<string, string>());
  private readonly nomeDoProduto = (id: string) => this.nomes().get(id) ?? null;

  private readonly pagamentos = signal<PagamentoPendente[]>([]);
  protected readonly aguardando = computed(() => this.pagamentos().filter((item) => !item.pago));
  protected readonly confirmados = computed(() => this.pagamentos().filter((item) => item.pago));
  protected readonly ESPERA_MAXIMA_MIN = ESPERA_MAXIMA_MIN;
  protected readonly atrasados = signal<ReadonlySet<string>>(new Set());
  protected readonly emConfirmacao = signal<PagamentoPendente | null>(null);
  protected readonly emCancelamento = signal<PagamentoPendente | null>(null);
  protected readonly cancelando = signal(false);
  protected readonly observacao = signal('');
  protected readonly confirmando = signal(false);
  protected readonly erro = signal<string | null>(null);

  ngOnInit(): void {
    liberarAlertaPronto();
    this.carregar();
    this.servico.nomesDosProdutos().subscribe({ next: (nomes) => this.nomes.set(nomes), error: () => undefined });
    const relogio = setInterval(() => this.carregar(), INTERVALO_ATUALIZACAO_MS);
    this.destroyRef.onDestroy(() => clearInterval(relogio));
  }

  protected itens(pagamento: PagamentoPendente): string[] {
    const itens = pagamento.pedido.itens;
    const contar = (tamanho: 'MEDIA' | 'GRANDE') =>
      itens.filter((item) => item.tamanho === tamanho).reduce((soma, item) => soma + item.quantidade, 0);
    return [
      ...descreverPizzas(contar('MEDIA'), contar('GRANDE')),
      ...itens.filter((item) => !item.tamanho).map((item) => `${item.quantidade}x ${nomeDoItem(item.nome, item.categoria)}`),
    ];
  }

  protected rotulo(pagamento: PagamentoPendente): string {
    return ROTULO_PAGAMENTO[pagamento.pedido.pagamento];
  }

  protected conversaDeConfirmacao(pagamento: PagamentoPendente): string | null {
    return linkConversaWhatsApp(
      pagamento.telefone,
      textoConfirmacaoWhatsApp(pagamento.pedido, pagamento.cliente, this.nomeDoProduto),
    );
  }

  protected conversaDeCobranca(pagamento: PagamentoPendente): string | null {
    return linkConversaWhatsApp(pagamento.telefone, textoCobrancaWhatsApp(pagamento.pedido, pagamento.cliente));
  }

  protected conversaComLink(pagamento: PagamentoPendente): string | null {
    return linkConversaWhatsApp(
      pagamento.telefone,
      textoLinkPagamentoWhatsApp(pagamento.pedido, pagamento.cliente, this.nomeDoProduto),
    );
  }

  protected abrir(pagamento: PagamentoPendente): void {
    this.erro.set(null);
    this.observacao.set('');
    this.emConfirmacao.set(pagamento);
  }

  protected fechar(): void {
    this.emConfirmacao.set(null);
    this.emCancelamento.set(null);
  }

  protected numero(pagamento: PagamentoPendente): string {
    return pagamento.pedido.id.slice(-6).toUpperCase();
  }

  protected abrirCancelamento(pagamento: PagamentoPendente): void {
    this.erro.set(null);
    this.emCancelamento.set(pagamento);
  }

  protected cancelar(pagamento: PagamentoPendente): void {
    this.cancelando.set(true);
    this.servico.cancelarPedido(pagamento.pedido.id).subscribe({
      next: () => {
        this.cancelando.set(false);
        this.fechar();
        this.pagamentos.update((lista) => lista.filter((item) => item.pedido.id !== pagamento.pedido.id));
      },
      error: (erro: HttpErrorResponse) => {
        this.cancelando.set(false);
        this.erro.set(
          erro.status === 409 ? JA_RESOLVIDO : 'Não foi possível cancelar. Tente de novo.',
        );
        this.carregar();
      },
    });
  }

  protected confirmar(pagamento: PagamentoPendente): void {
    this.confirmando.set(true);
    this.servico.confirmarPagamento(pagamento.pedido.id, this.observacao()).subscribe({
      next: (confirmado) => {
        this.confirmando.set(false);
        this.fechar();
        this.pagamentos.update((lista) =>
          lista.map((item) => (item.pedido.id === confirmado.pedido.id ? confirmado : item)),
        );
      },
      error: (erro: HttpErrorResponse) => {
        this.confirmando.set(false);
        this.erro.set(
          erro.status === 409 ? JA_RESOLVIDO : 'Não foi possível confirmar. Tente de novo.',
        );
        this.carregar();
      },
    });
  }

  protected registrarEnvio(pagamento: PagamentoPendente): void {
    this.servico.registrarConfirmacaoEnviada(pagamento.pedido.id).subscribe({
      next: () => this.pagamentos.update((lista) => lista.filter((item) => item.pedido.id !== pagamento.pedido.id)),
      error: () => this.carregar(),
    });
  }

  private carregar(): void {
    this.servico.listarPagamentos().subscribe({
      next: (lista) => {
        this.pagamentos.set(lista);
        this.avisar();
      },
      error: () => undefined,
    });
  }

  private avisar(): void {
    const agora = Date.now();
    const aguardando = this.aguardando();
    const { novos, atrasados } = this.avisos.avaliar(aguardando, agora);
    this.atrasados.set(
      new Set(aguardando.filter((item) => pagamentoAtrasado(item, agora)).map((item) => item.pedido.id)),
    );
    if (atrasados.length > 0) {
      tocarPagamentoAtrasado();
      this.snackbar.mostrar(
        atrasados.length === 1
          ? `Pedido #${this.numero(atrasados[0])} espera o pagamento há mais de ${ESPERA_MAXIMA_MIN} minutos.`
          : `${atrasados.length} pedidos esperam o pagamento há mais de ${ESPERA_MAXIMA_MIN} minutos.`,
      );
    } else if (novos.length > 0) {
      tocarPagamentoNovo();
      this.snackbar.mostrar(
        novos.length === 1 ? 'Novo pedido aguardando pagamento.' : `${novos.length} novos pedidos aguardando pagamento.`,
      );
    }
  }
}
