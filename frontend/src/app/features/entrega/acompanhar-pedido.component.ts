import { BarraAcaoComponent } from './barra-acao.component';
import { TOPICOS, ROTAS } from '../../core/config/caminhos';
import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IMessage } from '@stomp/stompjs';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy, lucideSend } from '@ng-icons/lucide';
import { map } from 'rxjs';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { CRIAR_CLIENTE_STOMP } from '../../core/notificacoes/pedidos-prontos.service';
import { linkWhatsAppPedido } from './whatsapp';
import { ETAPAS_RETIRADA, ETAPAS_STATUS, ItemPedidoEntrega, PedidoEntrega, ROTULO_PAGAMENTO, StatusEntrega } from './dados';

function isCalzone(item: ItemPedidoEntrega): boolean {
  return /calzone/i.test(item.categoria ?? '');
}
import { EntregaService } from './entrega.service';
import { pixCopiaECola } from './pix';

interface MensagemStatus {
  pedidoId: string;
  status: StatusEntrega;
}

@Component({
  selector: 'app-acompanhar-pedido',
  imports: [BarraAcaoComponent, MoedaPipe, NgIcon, NgTemplateOutlet, RouterLink],
  viewProviders: [provideIcons({ lucideCheck, lucideCopy, lucideSend })],
  template: `
    @if (carregando()) {
      <p class="aviso">Carregando seu pedido...</p>
    } @else if (pedido(); as pedido) {
      <section class="bloco">
        <h1 class="titulo-acompanhar">Acompanhe seu pedido</h1>
        <p class="rotulo">#{{ pedido.id.slice(-6) }}</p>
        <ol class="etapas">
          @for (etapa of etapas(); track etapa.status; let i = $index) {
            <li [class.feita]="i <= indiceAtual()" [class.atual]="i === indiceAtual()">
              <span class="marca">
                @if (i < indiceAtual()) {
                  <ng-icon name="lucideCheck" />
                } @else {
                  {{ i + 1 }}
                }
              </span>
              <span>{{ etapa.rotulo }}</span>
              @if (horaDaEtapa(etapa.status); as hora) {
                <small class="hora-etapa">{{ hora }}</small>
              }
            </li>
          }
        </ol>
        @if (linkWhatsApp(); as link) {
          @if (pedido.pagamento !== 'PIX') {
            <ng-container [ngTemplateOutlet]="botaoZap" [ngTemplateOutletContext]="{ $implicit: link }" />
          }
        }
        <ng-template #botaoZap let-link>
          <a class="whatsapp" [href]="link" target="_blank" rel="noopener">
            <svg class="icone-whatsapp" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
            Enviar pedido pelo WhatsApp
          </a>
        </ng-template>
      </section>

      @if (codigoPix(); as codigo) {
        <section class="bloco">
          <p class="aviso-comprovante">Realize o pagamento e envie o comprovante</p>
          <p class="codigo-pix">{{ codigo }}</p>
          <button type="button" class="copiar-pix" (click)="copiarPix(codigo)">
            <ng-icon [name]="pixCopiado() ? 'lucideCheck' : 'lucideCopy'" />
            {{ pixCopiado() ? 'Código copiado' : 'Copiar código Pix' }}
          </button>
          @if (linkWhatsApp(); as link) {
            <ng-container [ngTemplateOutlet]="botaoZap" [ngTemplateOutletContext]="{ $implicit: link }" />
          }
        </section>
      }

      <section class="bloco">
        <h2>Resumo</h2>
        @for (secao of secoesItens(); track secao.titulo) {
          <div class="secao-itens">
            @if (secao.titulo) {
              <h3>{{ secao.titulo }}</h3>
            }
            <ul class="itens">
              @for (item of secao.itens; track $index) {
                <li>
                  <span>{{ item.quantidade }}x {{ rotuloItem(item) }}</span>
                  <strong>{{ item.subtotal | moeda }}</strong>
                </li>
              }
            </ul>
          </div>
        }
        <div class="totais">
          @if (!pedido.retirada) {
            <span>Taxa de entrega</span><span>{{ pedido.taxa | moeda }}</span>
          }
          <strong>Total</strong><strong>{{ pedido.total | moeda }}</strong>
          <span>Pagamento</span><span>{{ rotuloPagamento(pedido.pagamento) }}</span>
        </div>
      </section>

      @if (pedido.status === 'ENTREGUE') {
        <app-barra-acao [discreto]="true" (acionar)="pedirDeNovo(pedido.itens)">Pedir de novo</app-barra-acao>
      } @else {
        <app-barra-acao [semAcao]="true" />
      }
    } @else {
      <section class="bloco">
        <h1>Pedido não encontrado</h1>
        <p>Não achamos esse pedido na sua conta.</p>
      </section>
    }
  `,
  styles: `
    .aviso {
      color: #6b6b6b;
    }
    .bloco {
      display: grid;
      gap: 12px;
      padding: 16px 0;
      background: #fff;
    }
    .bloco + .bloco {
      border-top: 1px solid #ece6da;
    }
    h1,
    h2 {
      margin: 0;
      font-family: var(--fonte-titulo, serif);
      font-weight: 400;
    }
    h1 {
      font-size: 26px;
    }
    .titulo-acompanhar {
      font-size: 18px;
    }
    h2 {
      margin-bottom: 4px;
      font-size: 22px;
    }
    .rotulo {
      margin: 0;
      font-size: 12px;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    .etapas {
      display: grid;
      gap: 12px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .etapas li {
      position: relative;
      display: flex;
      align-items: center;
      gap: 12px;
      color: #9a9a9a;
    }
    .etapas li:not(:last-child)::after {
      content: '';
      position: absolute;
      left: 14px;
      top: 30px;
      width: 2px;
      height: 12px;
      background: #ece6da;
    }
    .etapas li.feita:not(.atual)::after {
      background: var(--cor-marca, #a13337);
    }
    .etapas li.feita,
    .etapas li.atual {
      color: #2a2a2a;
    }
    .etapas li.atual {
      font-weight: 700;
    }
    .marca {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: #ece6da;
      font-size: 13px;
      font-weight: 700;
    }
    .etapas li.feita .marca {
      background: var(--cor-marca, #a13337);
      color: #fff;
    }
    .aviso-atual {
      margin: 0;
      font-size: 13px;
      color: #8a8a8a;
    }
    .itens {
      display: grid;
      gap: 3px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .itens li {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    .totais {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 6px 12px;
      padding-top: 10px;
      border-top: 1px solid #ece6da;
      color: #6b6b6b;
    }
    .totais strong {
      color: #2a2a2a;
    }
    p {
      margin: 0;
    }
    .codigo-pix {
      margin: 0;
      padding: 10px 12px;
      border-radius: 10px;
      background: #f5f0e8;
      font-size: 13px;
      color: #6b6b6b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .copiar-pix {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      height: 44px;
      border: none;
      border-radius: 10px;
      background: var(--cor-marca, #a13337);
      color: #fff;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .hora-etapa {
      margin-left: auto;
      font-size: 13px;
      color: #8a8a8a;
    }
    .icone-whatsapp {
      width: 20px;
      height: 20px;
    }
    .secao-itens + .secao-itens {
      padding-top: 14px;
      border-top: 1px solid #ece6da;
    }
    .secao-itens h3 {
      margin: 0 0 1px;
      font-size: 13px;
      font-weight: 600;
      color: #6b6b6b;
    }
    .itens li {
      font-size: 13px;
      color: #6b6b6b;
    }
    .itens li strong,
    .totais strong {
      font-size: 13px;
      font-weight: 600;
      color: #6b6b6b;
    }
    .aviso-comprovante {
      margin: 0;
      text-align: center;
      font-weight: 700;
      color: var(--cor-marca, #a13337);
    }
    .whatsapp {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 14px;
      border-radius: 12px;
      background: #25d366;
      color: #fff;
      font-weight: 700;
      text-align: center;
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
export class AcompanharPedidoComponent {
  private readonly servico = inject(EntregaService);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly criarClienteStomp = inject(CRIAR_CLIENTE_STOMP);

  protected readonly etapas = computed(() => (this.pedido()?.retirada ? ETAPAS_RETIRADA : ETAPAS_STATUS));
  private readonly idPedido = toSignal(this.rota.paramMap.pipe(map((params) => params.get('id') ?? '')), {
    initialValue: this.rota.snapshot.paramMap.get('id') ?? '',
  });

  protected readonly carregando = signal(true);
  protected readonly linkWhatsApp = computed(() => {
    const pedido = this.pedido();
    if (!pedido) {
      return null;
    }
    const nomes = new Map<string, string>();
    this.servico.linhas().forEach((linha) => nomes.set(linha.produtoId, linha.nome));
    this.servico.bordas().forEach((borda) => nomes.set(borda.id, borda.nome));
    return linkWhatsAppPedido(pedido, this.servico.cliente()?.nome ?? null, (id) => nomes.get(id) ?? null);
  });
  protected readonly pedido = signal<PedidoEntrega | null>(null);
  protected readonly indiceAtual = computed(() => {
    const status = this.pedido()?.status;
    return ETAPAS_STATUS.findIndex((etapa) => etapa.status === status);
  });
  protected readonly codigoPix = computed(() => {
    const pedido = this.pedido();
    return pedido && pedido.pagamento === 'PIX' && pedido.status !== 'ENTREGUE'
      ? pixCopiaECola(pedido.total, pedido.id)
      : null;
  });
  protected readonly pixCopiado = signal(false);

  protected readonly secoesItens = computed(() => {
    const itens = this.pedido()?.itens ?? [];
    return [
      { titulo: 'Pizzas', itens: itens.filter((item) => item.tamanho) },
      { titulo: 'Calzones', itens: itens.filter((item) => !item.tamanho && isCalzone(item)) },
      { titulo: 'Bebidas', itens: itens.filter((item) => !item.tamanho && !isCalzone(item)) },
    ].filter((secao) => secao.itens.length > 0);
  });

  protected rotuloItem(item: ItemPedidoEntrega): string {
    const tamanho = item.tamanho ? (item.tamanho === 'GRANDE' ? 'G' : 'M') : '';
    return [tamanho, item.nome].filter((parte) => parte !== '').join(' · ');
  }

  protected copiarPix(codigo: string): void {
    navigator.clipboard
      ?.writeText(codigo)
      .then(() => {
        this.pixCopiado.set(true);
        setTimeout(() => this.pixCopiado.set(false), 3000);
      })
      .catch(() => this.pixCopiado.set(false));
  }

  protected readonly rotuloStatusAtual = computed(() => this.etapas()[Math.max(this.indiceAtual(), 0)].rotulo);

  constructor() {
    if (!this.servico.cliente()) {
      this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.pedido(this.idPedido()) } });
      return;
    }
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
    this.servico.buscarPedido(this.idPedido()).subscribe({
      next: (pedido) => {
        this.pedido.set(pedido);
        this.carregando.set(false);
      },
      error: (erro: HttpErrorResponse) => {
        this.carregando.set(false);
        if (erro.status === 401) {
          this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.pedido(this.idPedido()) } });
        }
      },
    });
    this.escutarStatus();
  }

  protected horaDaEtapa(status: StatusEntrega): string | null {
    const pedido = this.pedido();
    const quando =
      status === 'RECEBIDO'
        ? pedido?.criadoEm
        : status === 'EM_PREPARO'
          ? pedido?.inicioPreparo
          : status === 'SAIU_PARA_ENTREGA'
            ? pedido?.finalizadoEm
            : status === 'ENTREGUE'
              ? pedido?.entregueEm
              : null;
    if (!quando) {
      return null;
    }
    const texto = /[zZ]|[+-]\d{2}:\d{2}$/.test(quando) ? quando : quando.replace(/(\.\d{3})\d+/, '$1') + 'Z';
    const data = new Date(texto);
    return Number.isNaN(data.getTime()) ? null : data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  protected pedirDeNovo(itens: ItemPedidoEntrega[]): void {
    this.servico.repetirPedido(itens);
    this.router.navigateByUrl(ROTAS.entrega.inicio);
  }

  protected rotuloPagamento(forma: PedidoEntrega['pagamento']): string {
    return ROTULO_PAGAMENTO[forma];
  }

  private escutarStatus(): void {
    const cliente = this.criarClienteStomp();
    cliente.onConnect = () => {
      cliente.subscribe(TOPICOS.entregaPedido(this.idPedido()), (mensagem: IMessage) => {
        const aviso = JSON.parse(mensagem.body) as MensagemStatus;
        const etapa: Record<string, StatusEntrega> = {
          REGISTRADO: 'RECEBIDO',
          EM_PREPARO: 'EM_PREPARO',
          NO_FORNO: 'EM_PREPARO',
          PRONTO: 'SAIU_PARA_ENTREGA',
          ENTREGUE: 'ENTREGUE',
        };
        const status = etapa[aviso.status as string] ?? aviso.status;
        this.pedido.update((atual) => (atual ? { ...atual, status } : atual));
      });
    };
    cliente.activate();
    this.destroyRef.onDestroy(() => void cliente.deactivate());
  }
}
