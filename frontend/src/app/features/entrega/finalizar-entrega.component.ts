import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { ContadorQuantidadeComponent } from '../../shared/contador-quantidade/contador-quantidade.component';
import { CampoObservacaoComponent } from '../../shared/campo-observacao/campo-observacao.component';
import { ROTAS } from '../../core/config/caminhos';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBanknote, lucideBike, lucideClock, lucideCreditCard, lucideStore } from '@ng-icons/lucide';
import { iconePix } from '../../shared/icones/icone-pix';
import { SimNaoComponent } from '../../shared/sim-nao/sim-nao.component';
import { descreverDuracao } from '../../shared/util/data';
import { formatarValorDigitado, lerValorEmReais } from '../../shared/util/texto';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { FormaPagamentoEntrega, ROTULO_PAGAMENTO, formatarPontos } from './dados';
import { EntregaService, ItemCarrinho } from './entrega.service';

const FORMAS: FormaPagamentoEntrega[] = ['PIX', 'CARTAO', 'DINHEIRO'];

@Component({
  selector: 'app-finalizar-entrega',
  imports: [BarraAcaoComponent, CampoObservacaoComponent, ContadorQuantidadeComponent, MoedaPipe, NgIcon, SimNaoComponent],
  viewProviders: [provideIcons({ lucideBanknote, lucideBike, lucideClock, lucideCreditCard, iconePix, lucideStore })],
  template: `
    <section class="bloco">
      <div class="cabecalho-sacola">
        <h1>Seu pedido</h1>
      </div>
      <ul class="itens">
        @for (item of servico.itens(); track item.chave) {
          <li class="item">
            <span class="titulo-item">{{ tituloItem(item) }}</span>
            <strong class="preco-item">
              @if (item.porPontos) {
                {{ pontosTexto((item.pontos ?? 0) * item.quantidade) }} <small>pts</small>
              } @else {
                {{ item.preco * item.quantidade | moeda }}
              }
            </strong>
            @if (descricaoItem(item); as descricao) {
              <span class="descricao-item">{{ descricao }}</span>
            }
            <span class="rodape-item">
              @if (servico.rotaDeEdicao(item.chave); as rota) {
                <button type="button" class="alterar-item" (click)="editar($event, rota)">Alterar</button>
              }
              <!-- Item de pontos (ou pizza com borda de pontos) vale uma unidade: só dá para tirar. -->
              @if (item.porPontos || item.pontosBorda !== null) {
                <button type="button" class="alterar-item" (click)="servico.removerItem(item.chave)">Remover</button>
              } @else {
                <app-contador-quantidade
                  class="contador-item"
                  [capsula]="true"
                  [quantidade]="item.quantidade"
                  [lixeiraNoMinimo]="true"
                  (quantidadeChange)="servico.alterarQuantidadeItem(item.chave, $event - item.quantidade)"
                  (remover)="servico.removerItem(item.chave)"
                />
              }
            </span>
            @if (item.pontosBorda !== null) {
              <span class="pontos-item">
                <button type="button" class="pilula-pontos ativa" (click)="servico.tirarBordaPorPontos(item.chave)">
                  ✓ Borda com pontos (-{{ pontosTexto(item.pontosBorda) }} pts) · Remover
                </button>
              </span>
            }
          </li>
        } @empty {
          <li class="vazio">Seu carrinho está vazio.</li>
        }
      </ul>
      <div class="totais">
        <span>Subtotal</span><span>{{ servico.subtotal() | moeda }}</span>
        @if (servico.pontosUsados() > 0) {
          <span>Pontos usados</span><span>-{{ pontosTexto(servico.pontosUsados()) }} pts</span>
        }
        @if (!servico.retirada()) {
          <span>Taxa de entrega</span><span>{{ servico.taxaAtual() | moeda }}</span>
        }
        <strong class="total">Total</strong><strong class="total">{{ servico.total() | moeda }}</strong>
      </div>
      @if (servico.itens().length > 0 && !servico.temComida()) {
        <p class="erro" role="alert">Adicione pelo menos uma pizza ou um calzone. Não enviamos pedido só de bebidas.</p>
      }
    </section>

    <section class="bloco">
      <h2>Como você quer receber?</h2>
      <div class="formas duas" role="radiogroup" aria-label="Entrega ou retirada">
        <button type="button" role="radio" [attr.aria-checked]="!servico.retirada()" [class.ativa]="!servico.retirada()" (click)="servico.retirada.set(false)">
          <ng-icon name="lucideBike" />
          Entrega
        </button>
        <button type="button" role="radio" [attr.aria-checked]="servico.retirada()" [class.ativa]="servico.retirada()" (click)="servico.retirada.set(true)">
          <ng-icon name="lucideStore" />
          Retirada
        </button>
      </div>
      <div class="box-info">
        @if (servico.tempos(); as tempos) {
          <p class="tempo-medio">
            <ng-icon name="lucideClock" aria-hidden="true" />
            {{ servico.retirada() ? 'Tempo médio de retirada: ' : 'Tempo médio de entrega: ' }}
            <strong>{{ duracao(servico.retirada() ? tempos.retiradaMin : tempos.entregaMin) }}</strong>
          </p>
        }
        <p class="somente-delivery">
          Pedidos aqui são só para entrega ou retirada. Para comer no salão, o pedido deve ser feito direto ao atendente.
        </p>
      </div>
    </section>

    @if (!servico.retirada()) {
    <section class="bloco">
      <h2>Endereço de entrega</h2>
      <div class="grade">
        <label class="larga">
          <span>Rua *</span>
          <input type="text" autocomplete="address-line1" [value]="rua()" (input)="rua.set(valor($event))" />
        </label>
        <label>
          <span>Número</span>
          <input type="text" inputmode="numeric" autocomplete="address-line2" [value]="numero()" (input)="numero.set(valor($event))" />
        </label>
        <label>
          <span>Bairro *</span>
          <input type="text" [value]="bairro()" (input)="bairro.set(valor($event))" />
        </label>
        <label class="larga">
          <span>Ponto de referência</span>
          <input type="text" [value]="complemento()" (input)="complemento.set(valor($event))" />
        </label>
      </div>
    </section>
    }

    <!-- Tudo pago com pontos e sem taxa: não há o que pagar. -->
    @if (!semPagamento()) {
    <section class="bloco">
      <h2>Qual vai ser a forma de pagamento?</h2>
      <div class="formas" role="radiogroup" aria-label="Forma de pagamento">
        @for (forma of formas; track forma) {
          <button type="button" role="radio" class="forma-principal" [attr.aria-checked]="pagamento() === forma" [class.ativa]="pagamento() === forma" (click)="pagamento.set(forma)">
            <ng-icon [name]="iconeDaForma[forma]" aria-hidden="true" />
            {{ rotulo(forma) }}
          </button>
        }
      </div>
      @if (pagamento() === 'DINHEIRO') {
        <div class="sub-pergunta">
        <p class="pergunta">Precisa de troco?</p>
        <app-sim-nao rotulo="Precisa de troco?" [(resposta)]="querTroco" (respostaChange)="erro.set(null)" />
        @if (querTroco()) {
          <label class="larga">
            <span>Troco para quanto? (R$) *</span>
            <input type="text" inputmode="numeric" placeholder="0,00" [value]="trocoTexto()" (input)="digitarTroco($event)" />
          </label>
          @if (troco(); as valorTroco) {
            <p class="aviso-retirada">Levaremos {{ valorTroco | moeda }} de troco.</p>
          }
        }
        </div>
      }
    </section>
    }

    <section class="bloco">
      <app-campo-observacao [(valor)]="observacao" [linhas]="2" />
    </section>

    @if (funcionamento.aberta() === false) {
      <p class="erro" role="alert">Estamos fechados agora. Os pedidos voltam quando abrirmos.</p>
    } @else if (erro()) {
      <p class="erro" role="alert">{{ erro() }}</p>
    }

    <app-barra-acao [clara]="true" [desabilitado]="enviando() || !servico.temComida() || funcionamento.aberta() === false" (acionar)="confirmar()">
      <span class="acao">
        <span>{{ enviando() ? 'Enviando...' : 'Confirmar' }}</span>
        <span>{{ servico.total() | moeda }}</span>
      </span>
    </app-barra-acao>
  `,
  styles: `
    .pergunta {
      margin: 4px 0 0;
      font-size: 15px;
      font-weight: 600;
      color: #2a2a2a;
    }
    .acao {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
    }
    .formas.duas {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .formas.duas button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .formas.duas ng-icon {
      font-size: 18px;
    }
    .somente-delivery {
      margin: 0;
      font-size: 13px;
      line-height: 1.5;
      color: #8a8a8a;
    }
    .aviso-retirada {
      margin: 0;
      font-size: 14px;
      color: #2a2a2a;
    }
    .item {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: center;
      column-gap: 12px;
      row-gap: 2px;
      padding: 10px 0;
    }
    .titulo-item {
      font-size: 15px;
      font-weight: 600;
      color: #2a2a2a;
    }
    .preco-item {
      font-size: 15px;
      white-space: nowrap;
    }
    .rodape-item {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 2px;
    }
    .alterar-item {
      padding: 0;
      border: none;
      background: none;
      font: inherit;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--cor-marca, #5c1616);
      cursor: pointer;
    }
    .alterar-item:hover {
      text-decoration: underline;
    }
    .contador-item {
      margin-left: auto;
    }
    .pontos-item {
      grid-column: 1 / -1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-top: 6px;
    }
    .pilula-pontos {
      padding: 6px 12px;
      border: 1px solid #e2dcd5;
      border-radius: 999px;
      background: #f7f5f2;
      color: #6b1d1d;
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    /* Pontos já aplicados: a pílula fica preenchida e tocar nela remove a troca. */
    .pilula-pontos.ativa {
      border-color: #6b1d1d;
      background: #6b1d1d;
      color: #fff;
    }
    .pilula-pontos.ativa:hover {
      background: #5a1717;
    }
    .preco-item small {
      font-size: 12px;
      font-weight: 500;
      color: #9a948d;
    }
    .cabecalho-sacola {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .descricao-item {
      grid-column: 1;
      min-width: 0;
      font-size: 13px;
      color: #8a8a8a;
      overflow-wrap: anywhere;
    }
    .vazio {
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
    h2 {
      font-size: 20px;
    }
    .itens {
      display: grid;
      gap: 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .itens li + li {
      border-top: 1px solid #ece6da;
    }
    .totais {
      font-variant-numeric: tabular-nums;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 6px 12px;
      padding-top: 12px;
      border-top: 1px solid #ece6da;
      font-size: 14px;
      color: #8a8a8a;
    }
    .totais span:nth-child(even),
    .totais strong:last-child {
      text-align: right;
    }
    .totais .total {
      margin-top: 4px;
      font-size: 17px;
      color: #2a2a2a;
    }
    .totais .total:last-child {
      color: var(--cor-marca, #5c1616);
      font-weight: 700;
    }
    /* Tempo médio + aviso do salão num box informativo sutil. */
    .box-info {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 12px;
    }
    .tempo-medio {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 0;
      font-size: 14px;
      color: #2a2a2a;
    }
    .tempo-medio ng-icon {
      color: var(--cor-marca, #5c1616);
      font-size: 15px;
    }
    .tempo-medio strong {
      font-variant-numeric: tabular-nums;
    }
    .box-info .somente-delivery {
      margin: 0;
      font-size: 12.5px;
      line-height: 1.45;
    }
    .ajustar {
      color: var(--cor-marca, #5c1616);
      font-size: 14px;
      font-weight: 600;
    }
    .grade {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .larga {
      grid-column: 1 / -1;
    }
    label {
      display: grid;
      gap: 6px;
    }
    label span {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    input {
      height: 44px;
      padding: 0 12px;
      box-sizing: border-box;
      width: 100%;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      font: inherit;
      font-size: 15px;
    }
    input:focus {
      outline: none;
      border-color: var(--cor-marca, #5c1616);
    }
    .formas {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }
    .forma-principal {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
    }
    .forma-principal ng-icon {
      font-size: 17px;
      opacity: 0.85;
    }
    /* Pergunta complementar (cartão / troco) agrupada num card suave. */
    .sub-pergunta {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 16px;
    }
    .sub-pergunta .pergunta {
      margin: 0;
    }
    .formas button {
      height: 44px;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      color: #6b6b6b;
      cursor: pointer;
    }
    .formas button.ativa {
      border-color: var(--cor-marca, #5c1616);
      background: var(--cor-marca, #5c1616);
      color: #fff;
    }
    .erro {
      margin: 0 0 12px;
      color: var(--cor-marca, #5c1616);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinalizarEntregaComponent {
  protected readonly servico = inject(EntregaService);
  protected readonly funcionamento = inject(FuncionamentoService);
  private readonly router = inject(Router);

  protected readonly formas = FORMAS;
  protected readonly iconeDaForma: Record<FormaPagamentoEntrega, string> = {
    PIX: 'iconePix',
    CARTAO: 'lucideCreditCard',
    DINHEIRO: 'lucideBanknote',
    EM_ABERTO: 'lucideCreditCard',
  };
  protected readonly rua = signal('');
  protected readonly numero = signal('');
  protected readonly bairro = signal('');
  protected readonly complemento = signal('');
  protected readonly pagamento = signal<FormaPagamentoEntrega>('PIX');
  protected readonly semPagamento = computed(() => this.servico.itens().length > 0 && this.servico.total() === 0);
  protected readonly observacao = signal('');
  protected readonly querTroco = signal<boolean | null>(null);
  protected readonly trocoTexto = signal('');
  private readonly trocoPara = computed(() =>
    this.pagamento() === 'DINHEIRO' && this.querTroco() ? lerValorEmReais(this.trocoTexto()) : null,
  );
  protected readonly duracao = descreverDuracao;

  protected digitarTroco(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    campo.value = formatarValorDigitado(campo.value);
    this.trocoTexto.set(campo.value);
    this.erro.set(null);
  }

  protected readonly troco = computed(() => Math.max((this.trocoPara() ?? 0) - this.servico.total(), 0));
  protected readonly erro = signal<string | null>(null);
  protected readonly enviando = signal(false);

  constructor() {
    if (!this.servico.cliente()) {
      this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.finalizar } });
      return;
    }
    this.servico.carregarTempos();
    this.servico.carregarPontos();
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
  }

  protected readonly pontosTexto = formatarPontos;

  protected tituloItem(item: ItemCarrinho): string {
    if (item.tamanho) {
      return item.tamanho === 'GRANDE' ? 'Pizza G' : 'Pizza M';
    }
    return item.chave.startsWith('calzone:') ? 'Calzone' : item.nome;
  }

  protected descricaoItem(item: ItemCarrinho): string {
    const ehMontado = !!item.tamanho || item.chave.startsWith('calzone:');
    return [ehMontado ? item.nome : '', item.rotulo, item.observacao ? `Obs: ${item.observacao}` : '']
      .filter((parte) => !!parte)
      .join(' · ');
  }

  protected editar(evento: Event, rota: string): void {
    evento.preventDefault();
    this.router.navigateByUrl(rota);
  }

  protected rotulo(forma: FormaPagamentoEntrega): string {
    return ROTULO_PAGAMENTO[forma];
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected confirmar(): void {
    if (this.servico.itens().length === 0) {
      this.router.navigateByUrl(ROTAS.entrega.inicio);
      return;
    }
    if (!this.servico.temComida() || this.funcionamento.aberta() === false) {
      return;
    }
    const retirada = this.servico.retirada();
    if (!retirada && (this.rua().trim().length < 3 || this.bairro().trim().length < 2)) {
      this.erro.set('Preencha rua e bairro para a entrega.');
      return;
    }
    if (!this.semPagamento() && this.pagamento() === 'DINHEIRO' && this.querTroco() === null) {
      this.erro.set('Diga se você precisa de troco.');
      return;
    }
    if (!this.semPagamento() && this.pagamento() === 'DINHEIRO' && this.querTroco() && this.troco() === 0) {
      this.erro.set('O valor para troco precisa ser maior que o total do pedido.');
      return;
    }
    this.erro.set(null);
    this.enviando.set(true);
    this.servico
      .criarPedido(
        retirada ? null : { rua: this.rua(), numero: this.numero(), bairro: this.bairro(), complemento: this.complemento() },
        // Sem nada a pagar, vai como Pix (o servidor manda direto para a cozinha, sem esperar pagamento).
        this.semPagamento() ? 'PIX' : this.pagamento(),
        this.observacao(),
        this.semPagamento() ? null : this.trocoPara(),
        // Cartão agora é sempre na maquininha, na entrega ou retirada.
        !this.semPagamento() && this.pagamento() === 'CARTAO',
      )
      .subscribe({
        next: (pedido) => this.router.navigateByUrl(ROTAS.entrega.pedido(pedido.id)),
        error: (erro: HttpErrorResponse) => {
          this.enviando.set(false);
          if (erro.status === 401) {
            this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.finalizar } });
            return;
          }
          if (erro.status === 409) {
            // A pizzaria fechou enquanto o cliente montava o pedido.
            this.funcionamento.carregar();
            return;
          }
          this.erro.set('Não foi possível enviar o pedido. Tente de novo.');
        },
      });
  }
}
