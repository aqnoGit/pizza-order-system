import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { semAcento } from '../../shared/util/texto';
import { RodapeEntregaComponent } from './rodape-entrega.component';
import { VitrineFotosComponent } from './vitrine-fotos.component';
import { ROTAS } from '../../core/config/caminhos';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight, lucideMinus, lucidePlus, lucideShoppingBag } from '@ng-icons/lucide';
import { saudacaoPorHora } from '../../shared/util/saudacao';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { LinhaCardapio, TipoCalzoneEntrega, TipoPizzaEntrega, tipoDoCalzone } from './dados';
import { EntregaService } from './entrega.service';

type Secao = 'Pizzas' | 'Calzones' | 'Bebidas' | 'Outros';

const SECOES: Secao[] = ['Pizzas', 'Calzones', 'Bebidas', 'Outros'];

const SUBTITULOS: Partial<Record<Secao, string>> = {
  Bebidas: 'Não entregamos só bebidas',
};

function secaoDaLinha(linha: LinhaCardapio): Secao {
  if (linha.grupo === 'Pizza') {
    return 'Pizzas';
  }
  if (linha.grupo === 'Calzone') {
    return 'Calzones';
  }
  return linha.grupo;
}


@Component({
  selector: 'app-cardapio-entrega',
  imports: [RodapeEntregaComponent, BarraAcaoComponent, MoedaPipe, NgIcon, VitrineFotosComponent],
  viewProviders: [provideIcons({ lucideArrowRight, lucideMinus, lucidePlus, lucideShoppingBag })],
  template: `
    <section class="apresentacao fixo">
      <h1>{{ saudacao }}{{ servico.cliente() ? ', ' + servico.cliente()!.nome.split(' ')[0] : '' }}</h1>
      @if (fechada()) {
        <p class="fechado">
          No momento estamos fechados.
          @if (funcionamento.proximaAbertura(); as proxima) {
            <span>{{ proxima }}.</span>
          }
        </p>
      } @else {
        <p>O que vai querer hoje?</p>
      }
    </section>

    <div class="rolagem" [class.com-sacola]="servico.quantidadeTotal() > 0 && !fechada()">
      <app-vitrine-fotos />

      @if (servico.carregandoCardapio()) {
        <p class="aviso">Carregando cardápio...</p>
      } @else if (servico.erroCardapio()) {
        <p class="aviso" role="alert">
          Não foi possível carregar o cardápio.
          <button type="button" class="tentar" (click)="servico.carregarCardapio()">Tentar de novo</button>
        </p>
      }

      @for (secao of secoes(); track secao.titulo) {
        <section class="secao">
          <h2>{{ secao.titulo }}</h2>
          @if (secao.subtitulo) {
            <p class="subtitulo-secao">{{ secao.subtitulo }}</p>
          }

          @if (secao.pizza) {
            <ul class="lista">
              @for (tipo of secao.tipos; track tipo.tipo) {
                <li>
                  <button type="button" class="item" [disabled]="fechada()" (click)="abrirPagina(tipo.rota, tipo.tipo)">
                    <span class="texto">
                      <strong>{{ tipo.rotulo }}</strong>
                    </span>
                    <span class="preco a-partir">a partir de {{ tipo.minimo | moeda }}</span>
                  </button>
                </li>
              }
            </ul>
          } @else {
            <ul class="lista">
              @for (linha of secao.linhas; track linha.chave) {
                <li class="item">
                  <div class="texto">
                    <strong>{{ linha.nome }}</strong>
                    @if (servico.quantidade(linha.chave) > 0) {
                      <small>{{ linha.descricao }}</small>
                    }
                    <span class="preco">{{ linha.preco | moeda }}</span>
                  </div>
                  <div class="quantidade">
                    <button
                      type="button"
                      [attr.aria-label]="'Remover ' + linha.nome"
                      [disabled]="servico.quantidade(linha.chave) === 0"
                      (click)="servico.remover(linha.chave)"
                    >
                      <ng-icon name="lucideMinus" />
                    </button>
                    <span>{{ servico.quantidade(linha.chave) }}</span>
                    <button type="button" [attr.aria-label]="'Adicionar ' + linha.nome" [disabled]="fechada()" (click)="servico.adicionar(linha.chave)">
                      <ng-icon name="lucidePlus" />
                    </button>
                  </div>
                </li>
              }
            </ul>
          }
        </section>
      } @empty {
        @if (!servico.carregandoCardapio() && !servico.erroCardapio()) {
          <p class="aviso">Nenhum item disponível no momento.</p>
        }
      }
      <app-rodape-entrega />
    </div>

    @if (servico.quantidadeTotal() > 0 && !fechada()) {
      <app-barra-acao rotulo="Ver sacola" (acionar)="continuar()">
        <span class="sacola">
          <span class="sacola-icone">
            <ng-icon name="lucideShoppingBag" />
            <span class="sacola-quantidade">{{ servico.quantidadeTotal() }}</span>
          </span>
          <span class="sacola-texto">Ver sacola</span>
          <span class="sacola-valor">{{ servico.subtotal() | moeda }}</span>
        </span>
      </app-barra-acao>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    .fixo {
      flex: none;
    }
    .rolagem > app-rodape-entrega {
      margin-top: auto;
    }
    .sacola {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      width: 100%;
    }
    .sacola-icone {
      position: relative;
      justify-self: start;
      display: inline-flex;
      font-size: 26px;
    }
    .sacola-icone ng-icon {
      font-size: 26px;
    }
    .sacola-quantidade {
      position: absolute;
      right: -8px;
      bottom: -6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      box-sizing: border-box;
      border-radius: 9px;
      background: #fff;
      color: var(--cor-marca, #5c1616);
      font-size: 11px;
      font-weight: 700;
    }
    .sacola-texto {
      font-size: 17px;
      font-weight: 700;
    }
    .sacola-valor {
      justify-self: end;
      font-size: 16px;
      font-weight: 500;
    }
    .rolagem {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding-bottom: 12px;
    }
    .rolagem.com-sacola {
      padding-bottom: 80px;
    }
    .busca input {
      width: 100%;
      height: 44px;
      box-sizing: border-box;
      padding: 0 14px;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
    }
    .busca {
      display: block;
      margin-bottom: 14px;
    }
    .apresentacao h1 {
      margin: 8px 0 4px;
      font-family: var(--fonte-titulo, serif);
      font-size: 30px;
      font-weight: 400;
    }
    .apresentacao p {
      margin: 0 0 16px;
      color: #6b6b6b;
    }
    .aviso {
      color: #6b6b6b;
    }
    .tentar {
      border: none;
      background: none;
      color: var(--cor-marca, #5c1616);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .apresentacao p.fechado span {
      display: block;
    }
    button.item:disabled {
      cursor: default;
      opacity: 0.6;
    }
    .secao {
      margin-bottom: 24px;
      padding-top: 20px;
      border-top: 1px solid #ece6da;
    }

    .secao h2 {
      margin: 0 0 10px;
      font-family: var(--fonte-titulo, serif);
      font-size: 22px;
      font-weight: 400;
    }
    .subtitulo-secao {
      margin: -6px 0 10px;
      color: #8a8a8a;
      font-size: 14px;
    }
    .lista {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .lista > li + li {
      border-top: 1px solid #f2ede5;
    }
    .item {
      box-sizing: border-box;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px;
      border: none;
      border-radius: 12px;
      background: #fff;
      font: inherit;
      text-align: left;
      color: inherit;
    }
    button.item {
      cursor: pointer;
    }
    .texto {
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    .texto small {
      color: #8a8a8a;
    }
    .preco {
      margin-top: 4px;
      font-weight: 600;
      color: var(--cor-marca, #5c1616);
    }
    .preco.a-partir {
      margin-top: 0;
      font-weight: 400;
    }
    .quantidade {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .quantidade button {
      width: 36px;
      height: 36px;
      border: none;
      background: none;
      color: var(--cor-marca, #5c1616);
      font-size: 18px;
      cursor: pointer;
    }
    .quantidade button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .quantidade span {
      min-width: 18px;
      text-align: center;
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardapioEntregaComponent {
  protected readonly saudacao = saudacaoPorHora(new Date().getHours());
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);
  protected readonly funcionamento = inject(FuncionamentoService);
  /** Fechada: o cliente só olha o cardápio; nada entra na sacola. */
  protected readonly fechada = computed(() => this.funcionamento.aberta() === false);

  protected readonly busca = signal('');

  protected readonly secoes = computed(() => {
    const termo = semAcento(this.busca().trim());
    const linhas = this.servico.linhas().filter(
      (linha) =>
        !termo || semAcento(linha.nome).includes(termo) || semAcento(linha.descricao ?? '').includes(termo),
    );
    return SECOES.map((titulo) => {
      const linhasDaSecao = linhas.filter((linha) => secaoDaLinha(linha) === titulo);
      const tipos =
        titulo === 'Calzones'
          ? (['salgado', 'doce'] as TipoCalzoneEntrega[]).map((tipo) => {
              const precos = linhasDaSecao.filter((linha) => tipoDoCalzone(linha.nome) === tipo).map((linha) => linha.preco);
              return {
                tipo,
                rota: 'calzone',
                rotulo: tipo === 'doce' ? 'Calzone Doce' : 'Calzone Salgado',
                minimo: precos.length ? Math.min(...precos) : 0,
              };
            })
          : (['salgada', 'doce'] as TipoPizzaEntrega[]).map((tipo) => {
              const precos = linhasDaSecao.filter((linha) => linha.tipoPizza === tipo).map((linha) => linha.preco);
              return {
                tipo,
                rota: 'pizza',
                rotulo: tipo === 'doce' ? 'Pizza Doce' : 'Pizza Salgada',
                minimo: precos.length ? Math.min(...precos) : 0,
              };
            });
      const subtitulo = SUBTITULOS[titulo] ?? '';
      return { titulo, subtitulo, pizza: titulo === 'Pizzas' || titulo === 'Calzones', tipos, linhas: linhasDaSecao };
    }).filter((secao) => secao.linhas.length > 0);
  });

  constructor() {
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected abrirPagina(rota: string, tipo: string): void {
    this.router.navigateByUrl(`/${rota}/${tipo}`);
  }

  protected abrirPizza(tipo: TipoPizzaEntrega): void {
    this.router.navigateByUrl(ROTAS.entrega.pizza(tipo));
  }

  protected continuar(): void {
    this.router.navigateByUrl(ROTAS.entrega.finalizar);
  }
}
