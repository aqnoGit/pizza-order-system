import { ROTAS } from '../../core/config/caminhos';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBike, lucidePencil, lucideStore, lucideTrash2 } from '@ng-icons/lucide';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { FormaPagamentoEntrega, ROTULO_PAGAMENTO } from './dados';
import { EntregaService, ItemCarrinho } from './entrega.service';

const FORMAS: FormaPagamentoEntrega[] = ['PIX', 'CARTAO', 'DINHEIRO'];

@Component({
  selector: 'app-finalizar-entrega',
  imports: [MoedaPipe, NgIcon],
  viewProviders: [provideIcons({ lucideBike, lucidePencil, lucideStore, lucideTrash2 })],
  template: `
    <section class="bloco">
      <h1>Seu pedido</h1>
      <ul class="itens">
        @for (item of servico.itens(); track item.chave) {
          <li>
            <span class="nome-item">
              <span class="texto-item">{{ item.quantidade }}x {{ prefixo(item) }}{{ item.nome }}@if (item.rotulo) { · {{ item.rotulo }} }</span>
              @if (servico.rotaDeEdicao(item.chave); as rota) {
                <button type="button" class="editar-item" [attr.aria-label]="'Editar ' + item.nome" (click)="editar($event, rota)">
                  <ng-icon name="lucidePencil" />
                </button>
              }
            </span>
            <span class="preco-item">
              <strong>{{ item.preco * item.quantidade | moeda }}</strong>
              <button type="button" class="remover-item" [attr.aria-label]="'Tirar ' + item.nome + ' do carrinho'" (click)="servico.removerItem(item.chave)">
                <ng-icon name="lucideTrash2" />
              </button>
            </span>
          </li>
        } @empty {
          <li class="vazio">Seu carrinho está vazio.</li>
        }
      </ul>
      <div class="totais">
        @if (!servico.retirada()) {
          <span>Taxa de entrega</span><span>{{ servico.taxaAtual() | moeda }}</span>
        }
        <strong>Total</strong><strong>{{ servico.total() | moeda }}</strong>
      </div>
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
      <p class="aviso-retirada">
        {{ servico.retirada() ? 'Tempo médio de retirada: ' + servico.tempoRetiradaMin + ' min' : 'Tempo médio de entrega: ' + servico.tempoEntregaMin + ' min' }}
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
          <span>Número *</span>
          <input type="text" inputmode="numeric" autocomplete="address-line2" [value]="numero()" (input)="numero.set(valor($event))" />
        </label>
        <label>
          <span>Bairro *</span>
          <input type="text" [value]="bairro()" (input)="bairro.set(valor($event))" />
        </label>
        <label class="larga">
          <span>Complemento</span>
          <input type="text" placeholder="Apartamento, bloco, referência" [value]="complemento()" (input)="complemento.set(valor($event))" />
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
    </section>

    <section class="bloco">
      <label class="larga">
        <span>Observação</span>
        <input type="text" placeholder="Ex.: sem cebola, troco para R$ 50" [value]="observacao()" (input)="observacao.set(valor($event))" />
      </label>
    </section>

    @if (erro()) {
      <p class="erro" role="alert">{{ erro() }}</p>
    }

    <button type="button" class="confirmar" [disabled]="enviando()" (click)="confirmar()">
      {{ enviando() ? 'Enviando pedido...' : 'Confirmar pedido · ' + (servico.total() | moeda) }}
    </button>
  `,
  styles: `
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
    .totais {
      padding-right: 34px;
    }
    .aviso-retirada {
      margin: 0;
      font-size: 14px;
      color: #6b6b6b;
    }
    .preco-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .remover-item {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: #6b6b6b;
      font-size: 16px;
      cursor: pointer;
    }
    .remover-item:hover {
      background: #f5f0e8;
      color: var(--cor-marca, #a13337);
    }
    .vazio {
      color: #6b6b6b;
    }
    .nome-item {
      display: flex;
      align-items: center;
      flex-wrap: nowrap;
      min-width: 0;
    }
    .texto-item {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .editar-item {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      margin-left: 6px;
      padding: 0;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: #6b6b6b;
      font-size: 16px;
      vertical-align: middle;
      cursor: pointer;
    }
    .editar-item:hover {
      background: #f5f0e8;
      color: var(--cor-marca, #a13337);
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
    .itens li {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
    }
    .itens li + li {
      border-top: 1px solid #ece6da;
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
    .confirmar {
      width: 100%;
      height: 44px;
      margin-top: 8px;
      border: none;
      border-radius: 10px;
      background: var(--cor-marca, #a13337);
      color: #fff;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .confirmar:disabled {
      opacity: 0.6;
      cursor: default;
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
  protected readonly erro = signal<string | null>(null);
  protected readonly enviando = signal(false);

  constructor() {
    if (!this.servico.cliente()) {
      this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.finalizar } });
      return;
    }
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
  }

  protected prefixo(item: ItemCarrinho): string {
    if (item.tamanho) {
      return (item.tamanho === 'GRANDE' ? 'G' : 'M') + ' · ';
    }
    return item.chave.startsWith('calzone:') ? 'Calz · ' : '';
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
    const retirada = this.servico.retirada();
    if (!retirada && (this.rua().trim().length < 3 || this.numero().trim() === '' || this.bairro().trim().length < 2)) {
      this.erro.set('Preencha rua, número e bairro para a entrega.');
      return;
    }
    this.erro.set(null);
    this.enviando.set(true);
    this.servico
      .criarPedido(
        retirada ? null : { rua: this.rua(), numero: this.numero(), bairro: this.bairro(), complemento: this.complemento() },
        this.pagamento(),
        this.observacao(),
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
