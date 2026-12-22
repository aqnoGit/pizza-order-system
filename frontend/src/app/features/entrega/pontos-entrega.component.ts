import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { BotaoSacolaComponent } from './botao-sacola.component';
import { ROTAS } from '../../core/config/caminhos';
import { ModalComponent } from '../../shared/admin-ui/modal.component';
import { TituloPaginaComponent } from '../../shared/titulo-pagina/titulo-pagina.component';
import { BordaEntrega, TamanhoEntrega, formatarPontos, formatarPorReal } from './dados';
import { EntregaService } from './entrega.service';

type AcaoDePontos =
  | { tipo: 'pizza'; tamanho: TamanhoEntrega }
  | { tipo: 'calzone' }
  | { tipo: 'borda'; borda: BordaEntrega }
  | { tipo: 'bebida'; produtoId: string };

interface ItemDePontos {
  chave: string;
  nome: string;
  subtitulo?: string;
  pontos: number;
  /** Os sabores custam valores diferentes: mostra o menor. */
  aPartirDe?: boolean;
  acao: AcaoDePontos;
}

interface SecaoDePontos {
  titulo: string;
  nota?: string;
  itens: ItemDePontos[];
}

/** Cardápio de pontos: o saldo do cliente e os itens que ele pode trocar, direto para a sacola. */
@Component({
  selector: 'app-pontos-entrega',
  imports: [NgIcon, MoedaPipe, TituloPaginaComponent, ModalComponent, BotaoSacolaComponent],
  viewProviders: [provideIcons({ lucideChevronDown })],
  host: { '[class.com-sacola]': 'mostrarSacola()' },
  template: `
    @if (servico.pontos(); as pontos) {
      <!-- Topo aberto no branco: saldo com o nível, a meta em segmentos (um por pedido) e o vencimento. -->
      <section class="cartao">
        <span class="rotulo-saldo">Seu saldo</span>
        <div class="linha-saldo">
          <span class="numero-saldo">{{ texto(servico.pontosRestantes()) }} pts</span>
        </div>
        @if (etapa(); as etapa) {
          <p class="meta">
            <strong>Você é {{ etapa.nivel }}</strong>
            <span>{{ etapa.texto }}</span>
          </p>
          <div class="segmentos" [style.grid-template-columns]="'repeat(' + etapa.total + ', 1fr)'" role="progressbar"
            [attr.aria-valuenow]="etapa.feitos" aria-valuemin="0" [attr.aria-valuemax]="etapa.total">
            @for (feito of etapa.segmentos; track $index) {
              <span [class.feito]="feito"></span>
            }
          </div>
        }
        @if (pontos.venceEm) {
          <!-- Os pontos mais antigos: quantos vencem e quando. -->
          @if (pontosVencendo() > 0) {
            <p class="vence">{{ texto(pontosVencendo()) }} pts vencem em {{ dataCurta(pontos.venceEm) }}</p>
          }
        }
        <!-- Regras em tópicos, abaixo do vencimento e antes da linha que separa as seções. -->
        <button type="button" class="recolher" [attr.aria-expanded]="regrasAbertas()" aria-controls="regras-pontos"
          (click)="regrasAbertas.set(!regrasAbertas())">
          Como funciona
          <ng-icon name="lucideChevronDown" strokeWidth="1.75" aria-hidden="true" [class.fechado]="!regrasAbertas()" />
        </button>
        @if (regrasAbertas()) {
        <ul class="regras" id="regras-pontos">
          <li>
            <span>Cada {{ 1 | moeda }} em produtos gera pontos conforme seu nível.</span>
          </li>
          <li>
            <span>Centavos, taxa de entrega, promoções e pedidos com resgate não acumulam.</span>
          </li>
          <li>
            <span>Os pontos são liberados após o pedido ser entregue e pago.</span>
          </li>
          <li>
            <span>Cada ponto vale por 12 meses a partir da data de liberação.</span>
          </li>
          @if (pontos.nivel; as nivel) {
            <!-- Pontos por real de cada nível, em texto corrido. -->
            <li>
              <span>Níveis:&#32;
                @for (faixa of nivel.faixas; track faixa.nome; let i = $index, total = $count) {{{ faixa.nome }} ({{ porReal(faixa.pontosPorReal) }} {{ faixa.pontosPorReal === 1 ? 'pt' : 'pts' }}){{ i === total - 1 ? '' : i === total - 2 ? ' e ' : ', ' }}}
                por real.</span>
            </li>
          }
        </ul>
        }
      </section>
    } @else {
      <app-titulo-pagina>Programa de pontos</app-titulo-pagina>
    }

    @if (aviso(); as texto) {
      <p class="aviso-troca" role="status">{{ texto }}</p>
    }

    @if (servico.carregandoCardapio() && totalDeItens() === 0) {
      <p class="aviso">Carregando...</p>
    } @else if (totalDeItens() === 0) {
      <p class="aviso">Nenhum item para trocar no momento.</p>
    } @else {
      @for (secao of secoes(); track secao.titulo) {
        @if (secao.itens.length > 0) {
          <h2>{{ secao.titulo }}</h2>
          @if (secao.nota) {
            <p class="nota">{{ secao.nota }}</p>
          }
          <ul class="lista">
            @for (item of secao.itens; track item.chave) {
              <li>
                <span class="item">
                  <span class="nome">{{ item.nome }}</span>
                  @if (item.subtitulo) {
                    <span class="subtitulo">{{ item.subtitulo }}</span>
                  }
                  <span class="custo">{{ item.aPartirDe ? 'a partir de ' : '' }}{{ texto(item.pontos) }} pts</span>
                </span>
                @if (item.pontos <= servico.pontosRestantes()) {
                  <button type="button" class="resgatar" (click)="resgatar(item)">Resgatar</button>
                } @else {
                  <span class="falta">Faltam {{ texto(item.pontos - servico.pontosRestantes()) }} pts</span>
                }
              </li>
            }
          </ul>
        }
      }
    }

    @if (mostrarSacola()) {
      <app-botao-sacola />
    }



    @if (bordaEscolhida(); as borda) {
      <app-modal titulo="Em qual pizza?" [largura]="440" (fechar)="bordaEscolhida.set(null)">
        <ul class="escolha">
          @for (pizza of servico.pizzasSemBorda(); track pizza.chave) {
            <li>
              <button type="button" (click)="colocarBorda(pizza.chave, borda)">
                <span>{{ pizza.tamanho === 'GRANDE' ? 'Pizza G' : 'Pizza M' }} · {{ pizza.nome }}</span>
                @if (pizza.porPontos) {
                  <small>com pontos</small>
                }
              </button>
            </li>
          }
        </ul>
      </app-modal>
    }
  `,
  styles: `
    /* Espaço para a barra da sacola não cobrir o último item. */
    :host(.com-sacola) {
      display: block;
      padding-bottom: 80px;
    }
    /* Topo aberto no fundo branco; só uma linha fina o separa das seções. */
    .cartao {
      margin-top: 8px;
      padding-bottom: 20px;
      border-bottom: 1px solid #efefef;
    }
    .rotulo-saldo {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #7a7a7a;
    }
    .linha-saldo {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 12px;
      margin-top: 2px;
    }
    .numero-saldo {
      font-family: var(--fonte-titulo);
      font-size: 34px;
      line-height: 1.1;
      color: #1a1a1a;
      font-variant-numeric: tabular-nums;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 2px 12px;
      margin: 16px 0 8px;
    }
    .meta strong {
      font-size: 14px;
      font-weight: 700;
      color: #6b1d1d;
    }
    .meta span {
      font-size: 13px;
      color: #6e6862;
    }
    /* Um segmento por pedido até o próximo nível; os feitos em bordô. */
    .segmentos {
      display: grid;
      gap: 5px;
      height: 8px;
    }
    .segmentos span {
      border-radius: 999px;
      background: #e2e2e2;
    }
    .segmentos span.feito {
      background: #6b1d1d;
    }
    .vence {
      margin: 12px 0 0;
      font-size: 12px;
      color: #7a7a7a;
    }
    small {
      margin-left: 3px;
      font-size: 12px;
      font-weight: 500;
      color: #9a948d;
    }
    /* Abre e fecha as regras; começa aberta a cada visita. */
    .recolher {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-top: 16px;
      padding: 0;
      border: none;
      background: none;
      font: inherit;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #7a7a7a;
      cursor: pointer;
    }
    .recolher ng-icon {
      font-size: 16px;
      transition: transform 0.15s ease;
    }
    .recolher ng-icon.fechado {
      transform: rotate(-90deg);
    }
    .regras {
      display: grid;
      gap: 6px;
      max-width: 560px;
      margin: 10px 0 0;
      padding: 0;
      list-style: none;
      font-size: 13px;
      line-height: 1.5;
      color: #6e6862;
    }
    /* Tópicos com bolinha; a continuação da frase alinha com o texto. */
    .regras li {
      position: relative;
      padding-left: 14px;
    }
    .regras li::before {
      content: '';
      position: absolute;
      top: 0.65em;
      left: 2px;
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: #b8b2ac;
    }
    .aviso,
    .nota {
      margin: 0;
      font-size: 13px;
      color: #6e6a65;
    }
    /* Aviso discreto no pé da tela, acima da barra da sacola, perto de onde a pessoa tocou. */
    .aviso-troca {
      position: fixed;
      left: 50%;
      bottom: 92px;
      z-index: 15;
      width: max-content;
      max-width: calc(100vw - 32px);
      margin: 0;
      padding: 10px 14px;
      box-sizing: border-box;
      border: 1px solid #ebe6e0;
      border-radius: 10px;
      background: #f7f5f2;
      box-shadow: 0 6px 18px rgba(40, 20, 15, 0.12);
      font-size: 14px;
      text-align: center;
      color: #2a2a2a;
      transform: translateX(-50%);
    }
    h2 {
      margin: 24px 0 4px;
      font-family: var(--fonte-titulo);
      font-size: 22px;
      font-weight: 500;
    }
    .nota {
      margin-bottom: 4px;
    }
    .lista,
    .escolha {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    /* Botão Resgatar (ou o "Faltam") sempre colado à direita. */
    .lista li > :last-child {
      margin-left: auto;
    }
    /* O último item da página não leva linha: logo abaixo já vem a do rodapé (horário). */
    .lista:last-of-type li:last-child {
      border-bottom: none;
    }
    .lista li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid #efece8;
      font-size: 15px;
      color: #2a2a2a;
    }
    .item {
      display: grid;
      gap: 2px;
    }
    .subtitulo {
      font-size: 13px;
      color: #8c8680;
    }
    .custo {
      font-size: 13px;
      font-weight: 600;
      color: #6b1d1d;
      font-variant-numeric: tabular-nums;
    }
    .resgatar {
      flex: none;
      padding: 6px 16px;
      border: none;
      border-radius: 999px;
      background: #6b1d1d;
      color: #fff;
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    .resgatar:hover {
      background: #5a1717;
    }
    .falta {
      flex: none;
      font-size: 13px;
      color: #8c8680;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .escolha {
      display: grid;
      gap: 8px;
    }
    .escolha button {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 12px 14px;
      border: 1px solid #e5ddd3;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
      text-align: left;
      color: #2a2a2a;
      cursor: pointer;
    }
    .escolha button:hover {
      border-color: #cfc6bc;
      background: #f7f5f2;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PontosEntregaComponent {

  /** Caminho até o próximo nível contado desde o zero: um segmento por pedido (3 até o Prata, 9 até o Ouro); no último, tudo cheio. */
  protected readonly etapa = computed(() => {
    const nivel = this.servico.pontos()?.nivel;
    if (!nivel) {
      return null;
    }
    const indice = Math.max(0, nivel.faixas.findIndex((faixa) => faixa.nome === nivel.nome));
    const atual = nivel.faixas[indice];
    const proxima = nivel.faixas[indice + 1];
    if (!proxima) {
      const total = Math.max(1, atual.pedidos);
      return {
        nivel: atual.nome,
        texto: 'Nível máximo atingido',
        total,
        feitos: total,
        segmentos: Array.from({ length: total }, () => true),
      };
    }
    const total = Math.max(1, proxima.pedidos);
    const feitos = Math.min(total, Math.max(0, nivel.pedidos));
    const faltam = total - feitos;
    return {
      nivel: atual.nome,
      texto: `Faltam ${faltam} ${faltam === 1 ? 'pedido' : 'pedidos'} para o próximo nível`,
      total,
      feitos,
      segmentos: Array.from({ length: total }, (_, i) => i < feitos),
    };
  });
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);

  private readonly funcionamento = inject(FuncionamentoService);

  protected readonly texto = formatarPontos;
  protected readonly mostrarSacola = computed(
    () => this.servico.quantidadeTotal() > 0 && this.funcionamento.aberta() !== false,
  );
  protected readonly bordaEscolhida = signal<BordaEntrega | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly regrasAbertas = signal(true);
  /** Os itens da sacola trocados por pontos gastam primeiro os mais antigos: desconta deles o que vence. */
  protected readonly pontosVencendo = computed(() => {
    const pontos = this.servico.pontos();
    if (!pontos) {
      return 0;
    }
    const naSacola = pontos.saldo - this.servico.pontosRestantes();
    const vencendo = Math.max(0, (pontos.pontosVencendo || pontos.saldo) - naSacola);
    // Nunca mais que o saldo mostrado.
    return Math.min(vencendo, this.servico.pontosRestantes());
  });
  protected readonly porReal = formatarPorReal;
  private avisoTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly secoes = computed<SecaoDePontos[]>(() => {
    const linhas = this.servico.linhas().filter((linha) => linha.pontos !== null);
    const pizzas = (['MEDIA', 'GRANDE'] as TamanhoEntrega[]).flatMap((tamanho): ItemDePontos[] => {
      const valores = linhas.filter((linha) => linha.grupo === 'Pizza' && linha.tamanho === tamanho).map((linha) => linha.pontos as number);
      return valores.length === 0
        ? []
        : [{
            chave: `pizza:${tamanho}`,
            nome: tamanho === 'GRANDE' ? 'Pizza Grande' : 'Pizza Média',
            pontos: Math.min(...valores),
            aPartirDe: new Set(valores).size > 1,
            acao: { tipo: 'pizza', tamanho },
          }];
    });
    const valoresCalzone = linhas.filter((linha) => linha.grupo === 'Calzone').map((linha) => linha.pontos as number);
    const calzones: ItemDePontos[] = valoresCalzone.length === 0 ? [] : [{
      chave: 'calzone',
      nome: 'Calzone',
      pontos: Math.min(...valoresCalzone),
      aPartirDe: new Set(valoresCalzone).size > 1,
      acao: { tipo: 'calzone' },
    }];
    const bordas: ItemDePontos[] = this.servico
      .bordas()
      .filter((borda) => borda.pontos !== null)
      .sort((a, b) => (a.pontos ?? 0) - (b.pontos ?? 0) || a.nome.localeCompare(b.nome))
      .map((borda) => ({ chave: `borda:${borda.id}`, nome: borda.nome, pontos: borda.pontos as number, acao: { tipo: 'borda', borda } }));
    const bebidas: ItemDePontos[] = linhas
      .filter((linha) => linha.grupo === 'Bebidas')
      .sort((a, b) => (a.pontos ?? 0) - (b.pontos ?? 0) || a.nome.localeCompare(b.nome))
      .map((linha) => ({ chave: `bebida:${linha.produtoId}`, nome: linha.nome, pontos: linha.pontos as number, acao: { tipo: 'bebida', produtoId: linha.produtoId } }));
    return [
      { titulo: 'Pizzas', itens: pizzas },
      { titulo: 'Calzones', itens: calzones },
      { titulo: 'Bordas recheadas', itens: bordas },
      { titulo: 'Bebidas', itens: bebidas },
    ];
  });

  protected readonly totalDeItens = computed(() =>
    this.secoes().reduce((soma, secao) => soma + secao.itens.length, 0),
  );

  constructor() {
    effect(() => {
      if (!this.servico.cliente()) {
        this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.pontos } });
      }
    });
    // Sempre busca de novo: o que pode ser trocado muda pela gestão.
    this.servico.carregarCardapio();
    this.servico.carregarPontos();
  }

  protected resgatar(item: ItemDePontos): void {
    const acao = item.acao;
    switch (acao.tipo) {
      case 'pizza':
        this.router.navigate([ROTAS.entrega.pizza('salgada')], { queryParams: { pontos: acao.tamanho } });
        return;
      case 'calzone':
        this.router.navigate([ROTAS.entrega.calzone('salgado')], { queryParams: { pontos: 1 } });
        return;
      case 'borda':
        this.trocarBorda(acao.borda);
        return;
      case 'bebida':
        if (this.servico.trocarBebidaPorPontos(acao.produtoId)) {
          this.avisar(`${item.nome} na sacola.`);
        }
    }
  }

  protected trocarBorda(borda: BordaEntrega): void {
    const pizzas = this.servico.pizzasSemBorda();
    if (pizzas.length === 0) {
      const temPizza = this.servico.itens().some((item) => item.chave.startsWith('pizza:'));
      this.avisar(
        temPizza
          ? 'Todas as pizzas da sacola já têm borda.'
          : 'Adicione uma pizza à sacola primeiro para resgatar a borda.',
      );
      return;
    }
    if (pizzas.length === 1) {
      this.colocarBorda(pizzas[0].chave, borda);
      return;
    }
    this.bordaEscolhida.set(borda);
  }

  protected colocarBorda(chavePizza: string, borda: BordaEntrega): void {
    this.bordaEscolhida.set(null);
    if (this.servico.colocarBordaPorPontos(chavePizza, borda.id)) {
      this.avisar(`Borda ${borda.nome} na pizza.`);
    }
  }

  /** "2026-03-10T20:00:00" → "10/03/2026". */
  protected dataCurta(data: string): string {
    const [ano, mes, dia] = data.slice(0, 10).split('-');
    return `${dia}/${mes}/${ano}`;
  }

  private avisar(texto: string): void {
    this.aviso.set(texto);
    clearTimeout(this.avisoTimer);
    this.avisoTimer = setTimeout(() => this.aviso.set(null), 3000);
  }
}

