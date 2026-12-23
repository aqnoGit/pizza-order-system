import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { BotaoComponent } from '../../shared/botao/botao.component';
import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { BotaoSacolaComponent } from './botao-sacola.component';
import { animarEtapa } from '../../core/config/transicao-telas';
import { PedidoEnviadoComponent } from './pedido-enviado.component';
import { RodapeEntregaComponent } from './rodape-entrega.component';
import { DadosPizzariaService } from '../../core/pizzaria/dados-pizzaria.service';
import { IconeWhatsappComponent } from '../../shared/icone-whatsapp/icone-whatsapp.component';
import { TOPICOS, ROTAS } from '../../core/config/caminhos';
import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ApplicationRef, ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { IMessage } from '@stomp/stompjs';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy, lucideSend } from '@ng-icons/lucide';
import { map } from 'rxjs';
import { ModalComponent } from '../../shared/admin-ui/modal.component';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { CRIAR_CLIENTE_STOMP } from '../../core/notificacoes/pedidos-prontos.service';
import { linkComprovanteWhatsApp, linkMensagemWhatsApp } from './whatsapp';
import {
  ETAPAS_RETIRADA,
  ETAPAS_STATUS,
  ItemPedidoEntrega,
  PedidoEntrega,
  StatusEntrega,
  formatarPontos,
  pagaNoAtoDoPedido,
  rotuloPagamentoDoPedido,
} from './dados';

function isCalzone(item: ItemPedidoEntrega): boolean {
  return /calzone/i.test(item.categoria ?? '');
}
import { SnackbarService } from '../../shared/snackbar/snackbar.service';
import { EntregaService } from './entrega.service';
import { pixCopiaECola } from './pix';

interface MensagemStatus {
  pedidoId: string;
  status: StatusEntrega;
}

const TEMPO_CONFIRMACAO_MS = 2200;

@Component({
  selector: 'app-acompanhar-pedido',
  imports: [IconeWhatsappComponent, BarraAcaoComponent, BotaoComponent, BotaoSacolaComponent, ModalComponent, MoedaPipe, NgIcon, NgTemplateOutlet, PedidoEnviadoComponent, RodapeEntregaComponent],
  viewProviders: [provideIcons({ lucideCheck, lucideCopy, lucideSend })],
  template: `
    @if (confirmacao(); as enviado) {
      <app-pedido-enviado [faltaPagar]="esperandoComprovante(enviado)" />
    } @else if (carregando()) {
      <div class="esqueleto" role="status" aria-label="Carregando seu pedido">
        <span class="titulo"></span><span class="curta"></span>
        <span class="linha"></span><span class="linha"></span><span class="linha"></span><span class="linha"></span>
        <span class="caixa"></span>
        <span class="linha"></span><span class="curta"></span>
      </div>
    } @else if (pedido(); as pedido) {
      <section class="bloco">
        <h1 class="titulo-acompanhar">
          @if (pedido.status === 'ENTREGUE') {
            Pedido finalizado{{ quandoTerminou(pedido.entregueEm) }}
          } @else if (pedido.status === 'CANCELADO') {
            Pedido cancelado{{ quandoTerminou(pedido.canceladoEm) }}
          } @else {
            Acompanhe seu pedido
          }
        </h1>
        <p class="rotulo">#{{ pedido.id.slice(-6) }}</p>
        <!-- Cancelado: o título já diz; não há etapas para mostrar. -->
        @if (pedido.status !== 'CANCELADO') {
          <ol class="etapas">
            @for (etapa of etapas(); track etapa.status; let i = $index) {
              <li [class.feita]="i <= indiceAtual()" [class.atual]="i === indiceAtual()">
                @let concluida = i < indiceAtual() || pedido.status === 'ENTREGUE' || (etapa.status === 'AGUARDANDO_PAGAMENTO' && !!pedido.pagamentoConfirmadoEm);
                <span class="marca" [class.em-andamento]="i === indiceAtual() && !concluida">
                  @if (concluida) {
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
        }
        @if (linkWhatsApp(); as link) {
          <!-- Enquanto o Pix não é pago, o botão fica junto do código Pix, logo abaixo. -->
          @if (!codigoPix()) {
            <ng-container [ngTemplateOutlet]="botaoZap" [ngTemplateOutletContext]="{ $implicit: link }" />
          }
        }
        <ng-template #botaoZap let-link>
          <a class="whatsapp" [href]="link" target="_blank" rel="noopener">
            <app-icone-whatsapp class="icone-whatsapp" />
            {{ esperandoComprovante(pedido) ? 'Enviar comprovante no WhatsApp' : 'Falar com a pizzaria no WhatsApp' }}
          </a>
        </ng-template>
      </section>

      @if (pedido.retirada && pedido.status !== 'ENTREGUE' && pedido.status !== 'CANCELADO') {
        <section class="bloco">
          <h2>Onde retirar</h2>
          <p class="endereco-retirada">{{ dadosPizzaria.dados().endereco }}</p>
        </section>
      }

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
          @if (pedido.status === 'AGUARDANDO_PAGAMENTO') {
            <p class="aviso-atual centro">O preparo começa após a confirmação do pagamento</p>
          }
        </section>
      }

      <section class="bloco">
        <h2>Resumo</h2>
        <!-- Promoção (combo) aparece como uma linha só, com o que veio nela embaixo. -->
        @if (promocoesDoPedido().length > 0) {
          <div class="secao-itens">
            <h3>Promoções</h3>
            <ul class="itens">
              @for (promocao of promocoesDoPedido(); track promocao.id) {
                <li class="promocao">
                  <span>{{ promocao.nome }}</span>
                  <strong>{{ promocao.subtotal | moeda }}</strong>
                  <small>{{ promocao.conteudo }}</small>
                </li>
              }
            </ul>
          </div>
        }
        @for (secao of secoesItens(); track secao.titulo) {
          <div class="secao-itens">
            @if (secao.titulo) {
              <h3>{{ secao.titulo }}</h3>
            }
            <ul class="itens">
              @for (item of secao.itens; track $index) {
                <li>
                  <span>{{ item.quantidade }}x {{ rotuloItem(item) }}</span>
                  @if (item.pontos && item.subtotal > 0) {
                    <strong>{{ pontosTexto(item.pontos) }} pontos + {{ item.subtotal | moeda }}</strong>
                  } @else if (item.pontos) {
                    <strong>{{ pontosTexto(item.pontos) }} pontos</strong>
                  } @else if (item.pontosBorda) {
                    <strong>{{ item.subtotal | moeda }} + {{ pontosTexto(item.pontosBorda) }} pontos</strong>
                  } @else {
                    <strong>{{ item.subtotal | moeda }}</strong>
                  }
                </li>
              }
            </ul>
          </div>
        }
        <div class="totais">
          @if (!pedido.retirada) {
            <span>Taxa de entrega</span><span>{{ pedido.taxa | moeda }}</span>
          }
          <strong class="total">Total</strong><strong class="total">{{ pedido.total | moeda }}</strong>
          <!-- Linhas em pares (rótulo à esquerda, valor à direita), sem caixa: assim tudo fica alinhado. -->
          @if (pedido.pontosUsados) {
            <span class="menor">Pontos usados</span><span class="menor">-{{ pontosTexto(pedido.pontosUsados) }} pts</span>
          }
          @if (textoPontosGanhos(pedido); as ganhos) {
            <span class="menor">{{ pedido.pontosGanhos ? 'Pontos ganhos' : 'Pontos a receber' }}</span>
            <span class="menor ganhos">{{ ganhos }}</span>
          }
          @if (pedido.total > 0) {
            <span class="menor">Pagamento</span><span class="menor">{{ rotuloPagamento(pedido) }}</span>
          }
          @if (pedido.trocoPara) {
            <span class="menor">Troco para</span><span class="menor">{{ pedido.trocoPara | moeda }}</span>
          }
        </div>
      </section>

      @if (pedido.status === 'AGUARDANDO_PAGAMENTO') {
        <button type="button" class="cancelar-pedido" (click)="abrirCancelamento()">Cancelar pedido</button>
      }

      @if (confirmandoCancelamento()) {
        <app-modal titulo="Você tem certeza que deseja cancelar o pedido?" [aviso]="true" (fechar)="confirmandoCancelamento.set(false)">
          <div class="acoes-cancelamento">
            <button type="button" (click)="confirmandoCancelamento.set(false)">Voltar</button>
            <button type="button" class="sim" [disabled]="cancelando()" (click)="cancelar()">
              {{ cancelando() ? 'Cancelando...' : 'Sim' }}
            </button>
          </div>
        </app-modal>
      }

      <!-- Pedido encerrado não tem mais o botão do WhatsApp lá em cima: fica só o contato. -->
      @if (!linkWhatsApp()) {
        <app-rodape-entrega [soAjuda]="true" />
      }

      <!-- Com itens na sacola, a barra de baixo é dela, e "Pedir de novo" vai para o corpo da tela. -->
      @if (pedido.status === 'ENTREGUE') {
        @if (mostrarSacola()) {
          <app-botao [larga]="true" (acionar)="pedirDeNovo(pedido.itens)">Pedir de novo</app-botao>
        } @else {
          <app-barra-acao (acionar)="pedirDeNovo(pedido.itens)">Pedir de novo</app-barra-acao>
        }
      }
    } @else {
      <section class="bloco">
        <h1>Pedido não encontrado</h1>
        <p>Não achamos esse pedido na sua conta.</p>
      </section>
    }

    @if (mostrarSacola()) {
      <app-botao-sacola />
    }
  `,
  styles: `
    /* Contorno da tela enquanto o pedido carrega. */
    .esqueleto {
      display: grid;
      gap: 16px;
      padding: 16px 0;
    }
    .esqueleto span {
      height: 18px;
      border-radius: 8px;
      background: #f0ebe4;
      animation: pulsar 1.2s ease-in-out infinite alternate;
    }
    .esqueleto .titulo {
      width: 70%;
      height: 30px;
    }
    .esqueleto .curta {
      width: 35%;
    }
    .esqueleto .caixa {
      height: 48px;
      margin: 8px 0;
    }
    @keyframes pulsar {
      to {
        opacity: 0.5;
      }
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
    /* Linha até a próxima bolinha: sai da base do círculo (centro + 15px) e vai até a próxima,
       mesmo quando a etapa tem a linha de previsão e fica mais alta. */
    .etapas li:not(:last-child)::after {
      content: '';
      position: absolute;
      left: 13.5px;
      top: calc(50% + 15px);
      width: 3px;
      border-radius: 2px;
      height: calc(50% - 3px);
      background: #ece6da;
    }
    .etapas li.feita:not(.atual)::after {
      background: var(--cor-marca, #5c1616);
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
      background: var(--cor-marca, #5c1616);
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
      background: var(--cor-marca, #5c1616);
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
    .itens li.promocao {
      flex-wrap: wrap;
      row-gap: 1px;
    }
    .itens li.promocao small {
      flex-basis: 100%;
      font-size: 12px;
      color: #8a8a8a;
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
    .cancelar-pedido {
      display: block;
      margin: 0 auto;
      padding: 10px 20px;
      border: 1px solid #e6d5d5;
      border-radius: 8px;
      background: #fff;
      font: inherit;
      font-size: 15px;
      font-weight: 600;
      color: #8a2b2b;
      cursor: pointer;
    }
    .cancelar-pedido:hover {
      border-color: #d9bcbc;
      background: #fbf6f6;
    }
    /* Pontos do pedido num box separado, entre o total e a forma de pagamento. */
    .acoes-cancelamento {
      display: flex;
      gap: 10px;
    }
    .acoes-cancelamento button {
      flex: 1;
      height: 48px;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-weight: 600;
      color: #2a2a2a;
      cursor: pointer;
    }
    .acoes-cancelamento .sim {
      border-color: var(--cor-marca, #5c1616);
      background: var(--cor-marca, #5c1616);
      color: #fff;
    }
    .endereco-retirada {
      margin: 0;
      font-size: 15px;
      line-height: 1.45;
    }
    .aviso-comprovante {
      margin: 0;
      text-align: center;
      font-weight: 700;
      color: var(--cor-marca, #5c1616);
    }
    .aviso-atual.centro {
      text-align: center;
    }
    /* WhatsApp como botão secundário: creme, borda discreta, ícone no vinho da pizzaria. */
    .whatsapp {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 42px;
      box-sizing: border-box;
      padding: 0 14px;
      border: 1px solid #e5ddd3;
      border-radius: 10px;
      background: #faf7f2;
      color: #2c1d18;
      font-size: 14.5px;
      font-weight: 600;
      text-align: center;
      text-decoration: none;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }
    .whatsapp:hover {
      border-color: #cfc3b2;
      background: #f4eee5;
    }
    .whatsapp .icone-whatsapp {
      width: 18px;
      height: 18px;
      color: var(--cor-marca, #5c1616);
    }
    /* Etapa em andamento: anel vinho com o número dela e a previsão logo abaixo. */
    .etapas li .marca.em-andamento {
      border: 2px solid var(--cor-marca, #5c1616);
      background: #fff;
      box-sizing: border-box;
      color: var(--cor-marca, #5c1616);
      font-size: 12.5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    /* Etapas futuras: círculo branco com borda fina e número discreto. */
    .etapas li:not(.feita) .marca {
      border: 1.5px solid #e5ddd3;
      background: #fff;
      box-sizing: border-box;
      color: #a39889;
      font-size: 12.5px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    /* Da etapa atual para a próxima: um trecho vinho descendo pela linha, indicando o caminho. */
    .etapas li.atual:not(:last-child)::after {
      background: #ece6da linear-gradient(var(--cor-marca, #5c1616), var(--cor-marca, #5c1616)) no-repeat;
      background-size: 100% 45%;
      animation: fluxo 1.4s ease-in-out infinite;
    }
    @keyframes fluxo {
      from { background-position: 0 -100%; }
      to { background-position: 0 200%; }
    }
    @media (prefers-reduced-motion: reduce) {
      .esqueleto span { animation: none; }
      .etapas li.atual:not(:last-child)::after { animation: none; background-position: 0 0; }
    }
    /* Resumo: Total em destaque; pagamento e troco menores, em tom neutro. */
    .totais {
      font-variant-numeric: tabular-nums;
    }
    .totais strong.total {
      margin-top: 4px;
      font-size: 17px;
      font-weight: 700;
      color: var(--cor-marca, #5c1616);
    }
    .totais strong.total:last-of-type {
      text-align: right;
    }
    .totais .menor {
      font-size: 13px;
      color: #8a8178;
    }
    .totais .ganhos {
      font-weight: 600;
      color: #2e7d32;
    }
    .totais > :nth-child(even) {
      text-align: right;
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
export class AcompanharPedidoComponent {
  private readonly servico = inject(EntregaService);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly criarClienteStomp = inject(CRIAR_CLIENTE_STOMP);

  protected readonly etapas = computed(() => {
    const pedido = this.pedido();
    const etapas = pedido?.retirada ? ETAPAS_RETIRADA : ETAPAS_STATUS;
    if (pedido?.status !== 'AGUARDANDO_PAGAMENTO' && !pedido?.pagamentoConfirmadoEm) {
      return etapas;
    }
    const [recebido, ...demais] = etapas;
    const rotulo = pedido.pagamentoConfirmadoEm ? 'Pagamento confirmado' : 'Aguardando pagamento';
    return [recebido, { status: 'AGUARDANDO_PAGAMENTO' as StatusEntrega, rotulo }, ...demais];
  });
  private readonly idPedido = toSignal(this.rota.paramMap.pipe(map((params) => params.get('id') ?? '')), {
    initialValue: this.rota.snapshot.paramMap.get('id') ?? '',
  });

  protected readonly carregando = signal(true);
  private readonly app = inject(ApplicationRef);
  private readonly recemEnviado = this.servico.consumirRecemEnviado(this.idPedido());
  /** Pedido recém-enviado: mostra a confirmação até os detalhes chegarem (e por um tempo que dê para ler). */
  protected readonly confirmacao = signal(this.recemEnviado);
  private confirmacaoLida = false;
  protected readonly pontosTexto = formatarPontos;

  /** "+65 pts": os ganhos depois de entregue e pago, ou os a receber antes; vazio se não rende. */
  protected textoPontosGanhos(pedido: PedidoEntrega): string {
    if (pedido.pontosGanhos) {
      return `+${formatarPontos(pedido.pontosGanhos)} pts`;
    }
    if (pedido.status === 'ENTREGUE' || pedido.status === 'CANCELADO' || !pedido.pontosQueRende) {
      return '';
    }
    return `+${formatarPontos(pedido.pontosQueRende)} pts`;
  }
  protected readonly linkWhatsApp = computed(() => {
    const pedido = this.pedido();
    // Pedido finalizado ou cancelado: não há mais o que conversar sobre ele.
    if (!pedido || pedido.status === 'ENTREGUE' || pedido.status === 'CANCELADO') {
      return null;
    }
    if (!this.esperandoComprovante(pedido)) {
      return linkMensagemWhatsApp(pedido);
    }
    // Só o aviso do comprovante, sem repetir o resumo do pedido (a pizzaria já tem o pedido).
    return linkComprovanteWhatsApp(pedido, this.servico.cliente()?.nome ?? null);
  });

  /**
   * Pix e cartão pelo link ainda sem pagamento confirmado: o botão é para mandar o comprovante.
   * Depois disso (ou em dinheiro/maquininha) ele vira uma conversa livre com a pizzaria.
   */
  protected esperandoComprovante(pedido: PedidoEntrega): boolean {
    return pagaNoAtoDoPedido(pedido) && pedido.status === 'AGUARDANDO_PAGAMENTO' && !pedido.pagamentoConfirmadoEm;
  }
  protected readonly pedido = signal<PedidoEntrega | null>(null);
  protected readonly indiceAtual = computed(() => {
    const pedido = this.pedido();
    const status = pedido?.status === 'RECEBIDO' && pedido.pagamentoConfirmadoEm ? 'AGUARDANDO_PAGAMENTO' : pedido?.status;
    return this.etapas().findIndex((etapa) => etapa.status === status);
  });
  protected readonly codigoPix = computed(() => {
    const pedido = this.pedido();
    // Pedido de R$ 0 (tudo com pontos, sem taxa): não tem o que pagar.
    return pedido && pedido.total > 0 && pedido.pagamento === 'PIX' && !['ENTREGUE', 'CANCELADO'].includes(pedido.status) && !pedido.pagamentoConfirmadoEm
      ? pixCopiaECola(pedido.total, pedido.id)
      : null;
  });
  private readonly funcionamento = inject(FuncionamentoService);
  protected readonly dadosPizzaria = inject(DadosPizzariaService);
  protected readonly mostrarSacola = computed(
    () => this.servico.quantidadeTotal() > 0 && this.funcionamento.aberta() !== false,
  );
  protected readonly pixCopiado = signal(false);
  protected readonly confirmandoCancelamento = signal(false);
  protected readonly cancelando = signal(false);
  private readonly snackbar = inject(SnackbarService);

  /** Itens de promoção juntos numa linha por promoção, com o total dela e o que veio dentro. */
  protected readonly promocoesDoPedido = computed(() => {
    const grupos = new Map<string, { id: string; nome: string; subtotal: number; partes: string[] }>();
    for (const item of this.pedido()?.itens ?? []) {
      if (!item.promocaoId) {
        continue;
      }
      const grupo = grupos.get(item.promocaoId) ?? { id: item.promocaoId, nome: item.promocao ?? 'Promoção', subtotal: 0, partes: [] };
      grupo.subtotal += item.subtotal;
      grupo.partes.push(`${item.quantidade}x ${this.rotuloItem(item)}`);
      grupos.set(item.promocaoId, grupo);
    }
    return [...grupos.values()].map((grupo) => ({ ...grupo, conteudo: grupo.partes.join(' · ') }));
  });

  protected readonly secoesItens = computed(() => {
    const itens = (this.pedido()?.itens ?? []).filter((item) => !item.promocaoId);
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
        this.mostrarDetalhes();
      },
      error: (erro: HttpErrorResponse) => {
        this.carregando.set(false);
        if (erro.status === 401) {
          this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.pedido(this.idPedido()) } });
          return;
        }
        if (this.recemEnviado) {
          // O envio deu certo: usa a resposta dele em vez de dizer que o pedido não existe.
          this.pedido.set(this.recemEnviado);
          this.mostrarDetalhes();
        }
      },
    });
    if (this.recemEnviado) {
      const leitura = setTimeout(() => {
        this.confirmacaoLida = true;
        this.mostrarDetalhes();
      }, TEMPO_CONFIRMACAO_MS);
      this.destroyRef.onDestroy(() => clearTimeout(leitura));
    }
    this.escutarStatus();
  }

  /** Sai da confirmação quando ela já foi lida e o pedido já carregou, o que vier por último. */
  private mostrarDetalhes(): void {
    if (!this.confirmacao() || !this.confirmacaoLida || this.carregando()) {
      return;
    }
    animarEtapa('troca', () => {
      this.confirmacao.set(null);
      this.app.tick();
    });
  }

  protected horaDaEtapa(status: StatusEntrega): string | null {
    const pedido = this.pedido();
    const quando =
      status === 'AGUARDANDO_PAGAMENTO'
        ? pedido?.pagamentoConfirmadoEm
        : status === 'RECEBIDO'
        ? pedido?.criadoEm
        : status === 'EM_PREPARO'
          ? pedido?.inicioPreparo
          : status === 'SAIU_PARA_ENTREGA'
            ? pedido?.finalizadoEm
            : status === 'ENTREGUE'
              ? pedido?.entregueEm
              : null;
    const data = this.lerData(quando);
    return data ? data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null;
  }

  /** " em 12/12 às 15:53" para o título do pedido finalizado ou cancelado. */
  protected quandoTerminou(quando: string | null | undefined): string {
    const data = this.lerData(quando);
    if (!data) {
      return '';
    }
    const dia = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return ` em ${dia} às ${hora}`;
  }

  private lerData(quando: string | null | undefined): Date | null {
    if (!quando) {
      return null;
    }
    const texto = /[zZ]|[+-]\d{2}:\d{2}$/.test(quando) ? quando : quando.replace(/(\.\d{3})\d+/, '$1') + 'Z';
    const data = new Date(texto);
    return Number.isNaN(data.getTime()) ? null : data;
  }

  protected abrirCancelamento(): void {
    this.snackbar.fechar();
    this.confirmandoCancelamento.set(true);
  }

  protected cancelar(): void {
    this.cancelando.set(true);
    this.servico.cancelarPedido(this.idPedido()).subscribe({
      next: () => {
        this.cancelando.set(false);
        this.confirmandoCancelamento.set(false);
        this.pedido.update((atual) => atual && { ...atual, status: 'CANCELADO' });
      },
      error: (erro: HttpErrorResponse) => {
        this.cancelando.set(false);
        this.snackbar.mostrar(
          erro.status === 409
            ? 'O pagamento já foi confirmado e o pedido não pode mais ser cancelado por aqui'
            : 'Não foi possível cancelar, tente de novo',
        );
      },
    });
  }

  protected pedirDeNovo(itens: ItemPedidoEntrega[]): void {
    this.servico.repetirPedido(itens);
    this.router.navigateByUrl(ROTAS.entrega.inicio);
  }

  protected rotuloPagamento(pedido: PedidoEntrega): string {
    return rotuloPagamentoDoPedido(pedido);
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
        this.pedido.update((atual) => {
          if (!atual) {
            return atual;
          }
          const pagou = atual.status === 'AGUARDANDO_PAGAMENTO' && !['AGUARDANDO_PAGAMENTO', 'CANCELADO'].includes(status);
          return { ...atual, status, pagamentoConfirmadoEm: pagou ? new Date().toISOString() : atual.pagamentoConfirmadoEm };
        });
      });
    };
    cliente.activate();
    this.destroyRef.onDestroy(() => void cliente.deactivate());
  }
}
