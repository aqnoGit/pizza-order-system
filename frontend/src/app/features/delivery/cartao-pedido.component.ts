import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RelogioService } from '../../core/tempo/relogio.service';
import { tempoDecorrido } from '../../shared/util/data';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { formatarTelefone } from '../../shared/util/texto';
import { linkConversaWhatsApp } from '../entrega/whatsapp';

@Component({
  selector: 'app-cartao-pedido',
  imports: [MoedaPipe],
  template: `
    <header>
      <span class="quem">
        <strong [title]="nome()">{{ nome() }}</strong>
        @if (telefoneFormatado(); as numero) {
          <span class="tel">
            @if (whatsapp(); as link) {
              <a class="contato" [href]="link" target="_blank" rel="noopener" title="Conversar no WhatsApp">{{ numero }}</a>
            } @else {
              <span class="contato">{{ numero }}</span>
            }
          </span>
        }
      </span>
      <span class="total">{{ total() | moeda }}</span>
    </header>
    <p class="itens">
      {{ itens().join(' · ') }}
      @for (bebida of bebidas(); track $index) {
        <mark>{{ bebida }}</mark>
      }
    </p>
    @if (endereco()) {
      <p>{{ endereco() }}</p>
    }
    @if (trocoPara(); as valor) {
      <p class="troco"><mark>Troco a levar: {{ valor - total() | moeda }}</mark></p>
    }
    @if (observacao()) {
      <p class="observacao">“{{ observacao() }}”</p>
    }
    @if (notaInterna()) {
      <p><strong>Equipe:</strong> {{ notaInterna() }}</p>
    }

    <footer>
      <div class="meta">
        @if (espera(); as tempo) {
          <span class="espera" [class.demorando]="tempo.minutos >= alertaMin()">{{ tempo.texto }}</span>
        }
        <span class="numero">#{{ id().slice(-6).toUpperCase() }}</span>
        @if (cobranca(); as c) {
          <span class="selo" [class.pago]="c.pago" [class.cobrar]="!c.pago">{{ c.texto }}</span>
        } @else if (pagamento()) {
          <span class="pagamento">{{ pagamento() }}</span>
        }
      </div>
      <div class="acoes" [class.embaixo]="acoesEmbaixo()">
        <ng-content />
      </div>
    </footer>
  `,
  styles: `
    /* Nome e telefone na mesma linha: o nome encurta com "…" se faltar espaço. */
    .quem { display: flex; align-items: baseline; gap: 6px; min-width: 0; overflow: hidden; white-space: nowrap; }
    .quem strong { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .tel { flex-shrink: 0; }
    .selo { padding: 2px 8px; border: 1px solid transparent; border-radius: 999px; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
    .selo.pago { border-color: #cfe5d3; background: #f1f8f2; color: #2e6b3a; }
    .selo.cobrar { border-color: #ecdcb8; background: #fbf6ea; color: #7a5a14; }
    .tel { font-size: 12.5px; color: #6b6b6b; }
    .contato { font-weight: 600; color: var(--cor-marca, #a13337); text-decoration: none; white-space: nowrap; }
    .total { flex-shrink: 0; white-space: nowrap; }
    a.contato:hover { text-decoration: underline; }
    :host {
      display: flex;
      flex: none;
      flex-direction: column;
      gap: 3px;
      box-sizing: border-box;
      padding: 10px 12px;
      border: 1px solid #e5dccd;
      border-radius: 10px;
      background: #fff;
      box-shadow: 0 1px 2px rgba(60, 45, 25, 0.08);
      transition: box-shadow 0.15s ease;
    }
    :host(:hover) {
      box-shadow: 0 3px 10px rgba(60, 45, 25, 0.14);
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 15px;
      overflow-wrap: anywhere;
      color: #2a2a2a;
    }
    .total {
      color: var(--cor-marca, #a13337);
      font-weight: 700;
      white-space: nowrap;
    }
    p {
      display: -webkit-box;
      flex: none;
      margin: 0;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      font-size: 13px;
      line-height: 1.4;
      color: #6b6b6b;
      overflow-wrap: anywhere;
    }
    .itens {
      display: block;
      font-size: 14px;
      color: #2a2a2a;
    }
    /* Bebidas e troco: badges neutros (antes um marca-texto amarelo). */
    mark {
      display: inline-block;
      margin: 1px 0 1px 4px;
      padding: 1px 7px;
      border: 1px solid #e5dccd;
      border-radius: 6px;
      background: #f7f3ec;
      color: #4a4037;
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.5;
    }
    .troco mark {
      margin-left: 0;
      border-color: #ecdcb8;
      background: #fbf6ea;
      color: #7a5a14;
    }
    .observacao {
      font-style: italic;
    }
    footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px 10px;
      margin-top: 6px;
      padding-top: 8px;
      border-top: 1px solid #f1ebe1;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .espera {
      font-size: 13px;
      font-weight: 600;
      color: #5f574c;
    }
    .espera.demorando {
      color: #b3261e;
    }
    .numero {
      margin-right: 2px;
      font-size: 12px;
      font-weight: 700;
      color: #7a7166;
    }
    .pagamento {
      font-size: 13px;
      color: #5f574c;
    }
    .acoes {
      display: flex;
      flex: 1 1 auto;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
      margin-left: auto;
    }
    .acoes.embaixo {
      flex-basis: 100%;
    }
    .acoes ::ng-deep .acao {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      box-sizing: border-box;
      min-height: 34px;
      padding: 4px 10px;
      white-space: nowrap;
      border: 1px solid var(--cor-marca, #a13337);
      border-radius: 8px;
      background: var(--cor-marca, #a13337);
      color: #fff;
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.2;
      text-align: center;
      text-decoration: none;
      cursor: pointer;
    }
    /* Ações do dia a dia (Entregue, Enviar confirmação): contorno vinho fino, sem fundo.
       O botão sólido fica só para Confirmar pagamento. */
    .acoes ::ng-deep .acao.contorno {
      border-color: var(--cor-marca, #a13337);
      background: transparent;
      color: var(--cor-marca, #a13337);
    }
    .acoes ::ng-deep .acao.contorno:hover {
      background: #f6f1ea;
    }
    .acoes ::ng-deep .acao.secundaria {
      border-color: #d9d0c2;
      background: #fff;
      color: var(--cor-marca, #a13337);
    }
    .acoes ::ng-deep .acao.discreta {
      margin-right: auto;
      padding: 4px 0;
      border-color: transparent;
      background: none;
      color: #6b6b6b;
    }
    .acoes ::ng-deep .acao.discreta:hover {
      color: var(--cor-marca, #a13337);
      text-decoration: underline;
    }
    @media (max-width: 1100px) {
      .acoes ::ng-deep .acao {
        min-height: 42px;
      }
    }
    @media (max-width: 480px) {
      .acoes.embaixo {
        gap: 5px;
      }
      .acoes.embaixo ::ng-deep .acao {
        font-size: 12px;
      }
      .acoes.embaixo ::ng-deep .acao:not(.discreta) {
        gap: 4px;
        padding: 4px 7px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartaoPedidoComponent {
  readonly id = input.required<string>();
  readonly total = input.required<number>();
  readonly cliente = input<string | null>(null);
  readonly endereco = input<string | null>(null);
  readonly telefone = input<string | null>(null);
  readonly itens = input<string[]>([]);
  readonly bebidas = input<string[]>([]);
  readonly pagamento = input('');
  /** Para quem leva o pedido: já está pago ou precisa cobrar na entrega/retirada. */
  readonly cobranca = input<{ pago: boolean; texto: string } | null>(null);
  readonly trocoPara = input<number | null>(null);
  readonly observacao = input<string | null>(null);
  readonly notaInterna = input<string | null>(null);
  readonly desde = input<string | null>(null);
  readonly alertaMin = input(20);
  readonly acoesEmbaixo = input(false);

  private readonly agora = inject(RelogioService).agora;
  protected readonly espera = computed(() => {
    const desde = this.desde();
    return desde ? tempoDecorrido(desde, this.agora()) : null;
  });

  protected readonly nome = computed(() => this.cliente() ?? 'Cliente');
  protected readonly digitos = computed(() => (this.telefone() ?? '').replace(/\D/g, ''));
  protected readonly telefoneFormatado = computed(() => (this.digitos().length >= 10 ? formatarTelefone(this.digitos()) : null));
  protected readonly whatsapp = computed(() =>
    linkConversaWhatsApp(
      this.telefone(),
      `Olá, ${this.nome()}! Aqui é da Pede Pizza, sobre o seu pedido #${this.id().slice(-6).toUpperCase()}.`,
    ),
  );
}
