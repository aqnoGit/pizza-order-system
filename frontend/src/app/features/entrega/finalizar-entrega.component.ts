import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { ContadorQuantidadeComponent } from '../../shared/contador-quantidade/contador-quantidade.component';
import { CampoObservacaoComponent } from '../../shared/campo-observacao/campo-observacao.component';
import { ROTAS } from '../../core/config/caminhos';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBike, lucideStore } from '@ng-icons/lucide';
import { SimNaoComponent } from '../../shared/sim-nao/sim-nao.component';
import { descreverDuracao } from '../../shared/util/data';
import { formatarValorDigitado, lerValorEmReais } from '../../shared/util/texto';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { FormaPagamentoEntrega, ROTULO_PAGAMENTO } from './dados';
import { EntregaService, ItemCarrinho } from './entrega.service';

const FORMAS: FormaPagamentoEntrega[] = ['PIX', 'CARTAO', 'DINHEIRO'];

@Component({
  selector: 'app-finalizar-entrega',
  imports: [BarraAcaoComponent, CampoObservacaoComponent, ContadorQuantidadeComponent, MoedaPipe, NgIcon, SimNaoComponent],
  viewProviders: [provideIcons({ lucideBike, lucideStore })],
  template: `
    <section class="bloco">
      <h1>Seu pedido</h1>
      <ul class="itens">
        @for (item of servico.itens(); track item.chave) {
          <li class="item">
            <span class="titulo-item">{{ tituloItem(item) }}</span>
            <strong class="preco-item">{{ item.preco * item.quantidade | moeda }}</strong>
            @if (descricaoItem(item); as descricao) {
              <span class="descricao-item">{{ descricao }}</span>
            }
            <span class="rodape-item">
              @if (servico.rotaDeEdicao(item.chave); as rota) {
                <button type="button" class="alterar-item" (click)="editar($event, rota)">Alterar</button>
              }
              <app-contador-quantidade
                class="contador-item"
                [quantidade]="item.quantidade"
                [lixeiraNoMinimo]="true"
                (quantidadeChange)="servico.alterarQuantidadeItem(item.chave, $event - item.quantidade)"
                (remover)="servico.removerItem(item.chave)"
              />
            </span>
          </li>
        } @empty {
          <li class="vazio">Seu carrinho está vazio.</li>
        }
      </ul>
      <div class="totais">
        <span>Subtotal</span><span>{{ servico.subtotal() | moeda }}</span>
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
      @if (servico.tempos(); as tempos) {
        <p class="aviso-retirada">
          {{ servico.retirada() ? 'Tempo médio de retirada: ' + duracao(tempos.retiradaMin) : 'Tempo médio de entrega: ' + duracao(tempos.entregaMin) }}
        </p>
      }
      <p class="somente-delivery">
        Os pedidos feitos nesta plataforma são só para entrega ou retirada. Para consumo na pizzaria, faça o pedido no salão, direto com o atendente.
      </p>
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
          <input type="text" placeholder="Ex.: ao lado da igreja" [value]="complemento()" (input)="complemento.set(valor($event))" />
        </label>
      </div>
    </section>
    }

    <section class="bloco">
      <h2>Qual vai ser a forma de pagamento?</h2>
      <div class="formas" role="radiogroup" aria-label="Forma de pagamento">
        @for (forma of formas; track forma) {
          <button type="button" role="radio" [attr.aria-checked]="pagamento() === forma" [class.ativa]="pagamento() === forma" (click)="pagamento.set(forma)">
            {{ rotulo(forma) }}
          </button>
        }
      </div>
      @if (pagamento() === 'CARTAO') {
        <p class="pergunta">Como prefere pagar com cartão?</p>
        <div class="formas cartao" role="radiogroup" aria-label="Como pagar com cartão">
          <button type="button" role="radio" [attr.aria-checked]="cartaoNaEntrega() === false" [class.ativa]="cartaoNaEntrega() === false" (click)="escolherCartao(false)">
            Pelo link
          </button>
          <button type="button" role="radio" [attr.aria-checked]="cartaoNaEntrega() === true" [class.ativa]="cartaoNaEntrega() === true" (click)="escolherCartao(true)">
            Na maquininha
          </button>
        </div>
        @if (cartaoNaEntrega() === false) {
          <p class="aviso-retirada">O link de pagamento será enviado no seu WhatsApp.</p>
        } @else if (cartaoNaEntrega() === true) {
          <p class="aviso-retirada">O pagamento deverá ser feito na entrega/retirada.</p>
        }
      }
      @if (pagamento() === 'DINHEIRO') {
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
      }
    </section>

    <section class="bloco">
      <app-campo-observacao [(valor)]="observacao" />
    </section>

    @if (erro()) {
      <p class="erro" role="alert">{{ erro() }}</p>
    }

    <app-barra-acao [clara]="true" [desabilitado]="enviando() || !servico.temComida()" (acionar)="confirmar()">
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
      font-size: 13px;
      font-weight: 600;
      color: var(--cor-marca, #a13337);
      cursor: pointer;
    }
    .contador-item {
      height: 32px;
      margin-left: auto;
      margin-right: -8px;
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
    .ajustar {
      color: var(--cor-marca, #a13337);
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
      border-color: var(--cor-marca, #a13337);
    }
    .formas {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }
    .formas.cartao {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .formas.cartao button {
      white-space: nowrap;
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
      border-color: var(--cor-marca, #a13337);
      background: var(--cor-marca, #a13337);
      color: #fff;
    }
    .erro {
      margin: 0 0 12px;
      color: var(--cor-marca, #a13337);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinalizarEntregaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);

  protected readonly formas = FORMAS;
  protected readonly rua = signal('');
  protected readonly numero = signal('');
  protected readonly bairro = signal('');
  protected readonly complemento = signal('');
  protected readonly pagamento = signal<FormaPagamentoEntrega>('PIX');
  protected readonly observacao = signal('');
  protected readonly querTroco = signal<boolean | null>(null);
  /** Só vale para cartão: true = maquininha na entrega/retirada, false = link de pagamento. */
  protected readonly cartaoNaEntrega = signal<boolean | null>(null);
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
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
  }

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

  protected escolherCartao(naEntrega: boolean): void {
    this.cartaoNaEntrega.set(naEntrega);
    this.erro.set(null);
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
    if (!this.servico.temComida()) {
      return;
    }
    const retirada = this.servico.retirada();
    if (!retirada && (this.rua().trim().length < 3 || this.bairro().trim().length < 2)) {
      this.erro.set('Preencha rua e bairro para a entrega.');
      return;
    }
    if (this.pagamento() === 'CARTAO' && this.cartaoNaEntrega() === null) {
      this.erro.set('Escolha se vai pagar o cartão pelo link ou na maquininha.');
      return;
    }
    if (this.pagamento() === 'DINHEIRO' && this.querTroco() === null) {
      this.erro.set('Diga se você precisa de troco.');
      return;
    }
    if (this.pagamento() === 'DINHEIRO' && this.querTroco() && this.troco() === 0) {
      this.erro.set('O valor para troco precisa ser maior que o total do pedido.');
      return;
    }
    this.erro.set(null);
    this.enviando.set(true);
    this.servico
      .criarPedido(
        retirada ? null : { rua: this.rua(), numero: this.numero(), bairro: this.bairro(), complemento: this.complemento() },
        this.pagamento(),
        this.observacao(),
        this.trocoPara(),
        this.cartaoNaEntrega() === true,
      )
      .subscribe({
        next: (pedido) => this.router.navigateByUrl(`/entrega/pedido/${pedido.id}`),
        error: (erro: HttpErrorResponse) => {
          this.enviando.set(false);
          if (erro.status === 401) {
            this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.finalizar } });
            return;
          }
          this.erro.set('Não foi possível enviar o pedido. Tente de novo.');
        },
      });
  }
}
