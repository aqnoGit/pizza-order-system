import { ROTAS } from '../../core/config/caminhos';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight, lucideMinus, lucidePlus, lucideShoppingCart } from '@ng-icons/lucide';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { LinhaCardapio, TipoCalzoneEntrega, TipoPizzaEntrega, tipoDoCalzone } from './dados';
import { EntregaService } from './entrega.service';

type Secao = 'Pizzas' | 'Calzones' | 'Bebidas' | 'Outros';

const SECOES: Secao[] = ['Pizzas', 'Calzones', 'Bebidas', 'Outros'];

function secaoDaLinha(linha: LinhaCardapio): Secao {
  if (linha.grupo === 'Pizza') {
    return 'Pizzas';
  }
  if (linha.grupo === 'Calzone') {
    return 'Calzones';
  }
  return linha.grupo;
}

function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

@Component({
  selector: 'app-cardapio-entrega',
  imports: [MoedaPipe, NgIcon],
  viewProviders: [provideIcons({ lucideArrowRight, lucideMinus, lucidePlus, lucideShoppingCart })],
  template: `
    <div class="rolagem">
      <section class="apresentacao">
        <h1>Boa noite{{ servico.cliente() ? ', ' + servico.cliente()!.nome.split(' ')[0] : '' }}</h1>
        <p>O que vai querer hoje?</p>
      </section>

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

          @if (secao.pizza) {
            <ul class="lista">
              @for (tipo of secao.tipos; track tipo.tipo) {
                <li>
                  <button type="button" class="item" (click)="abrirPagina(tipo.rota, tipo.tipo)">
                    <span class="texto">
                      <strong>{{ tipo.rotulo }}</strong>
                      @if (tipo.subtitulo) {
                  <small>{{ tipo.subtitulo }}</small>
                }
                    </span>
                    <span class="preco">a partir de {{ tipo.minimo | moeda }}</span>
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
                    <button type="button" [attr.aria-label]="'Adicionar ' + linha.nome" (click)="servico.adicionar(linha.chave)">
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
    </div>

    <div class="barra">
      <button type="button" class="carrinho" aria-label="Abrir carrinho" (click)="continuar()">
        <ng-icon name="lucideShoppingCart" />
        @if (servico.quantidadeTotal() > 0) {
          {{ servico.quantidadeTotal() }} {{ servico.quantidadeTotal() === 1 ? 'item' : 'itens' }} · {{ servico.total() | moeda }}
        }
      </button>
    </div>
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
    .rolagem {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding-bottom: 96px;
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
      color: var(--cor-marca, #a13337);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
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
    .lista {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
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
      color: var(--cor-marca, #a13337);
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
      border: 1px solid #d9d0c2;
      border-radius: 8px;
      background: #fff;
      color: var(--cor-marca, #a13337);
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
    .barra {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      box-sizing: border-box;
      padding: 14px 16px;
      background: var(--cor-marca, #a13337);
      color: #fff;
    }
    .carrinho {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      padding: 0;
      border: 0;
      background: transparent;
      color: #fff;
      font: inherit;
      cursor: pointer;
    }
    .carrinho ng-icon {
      font-size: 20px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardapioEntregaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);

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
                subtitulo: '',
                rotulo: tipo === 'doce' ? 'Calzone Doce' : 'Calzone Salgado',
                minimo: precos.length ? Math.min(...precos) : 0,
              };
            })
          : (['salgada', 'doce'] as TipoPizzaEntrega[]).map((tipo) => {
              const precos = linhasDaSecao.filter((linha) => linha.tipoPizza === tipo).map((linha) => linha.preco);
              return {
                tipo,
                rota: 'pizza',
                subtitulo: 'Escolha até 2 sabores',
                rotulo: tipo === 'doce' ? 'Pizza Doce' : 'Pizza Salgada',
                minimo: precos.length ? Math.min(...precos) : 0,
              };
            });
      return { titulo, pizza: titulo === 'Pizzas' || titulo === 'Calzones', tipos, linhas: linhasDaSecao };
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
    this.router.navigateByUrl(`${ROTAS.entrega.inicio}/${rota}/${tipo}`);
  }

  protected abrirPizza(tipo: TipoPizzaEntrega): void {
    this.router.navigateByUrl(ROTAS.entrega.pizza(tipo));
  }

  protected continuar(): void {
    this.router.navigateByUrl(ROTAS.entrega.finalizar);
  }
}
