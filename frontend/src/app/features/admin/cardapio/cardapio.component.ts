import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCupSoda,
  lucidePencil,
  lucidePizza,
  lucidePlus,
  lucideSearch,
  lucideShoppingBag,
  lucideUtensils,
  lucideChevronLeft,
  lucideChevronRight,
} from '@ng-icons/lucide';
import { SelectComponent } from '../../../shared/admin-ui/select.component';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { ToggleComponent } from '../../../shared/admin-ui/toggle.component';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { CardapioService, CategoriaProduto, DadosProduto, Produto, ehPizza } from './cardapio.service';
import { ProdutoFormComponent } from './produto-form.component';

type FiltroCategoria = 'Todos' | CategoriaProduto;

const MENSAGEM_ERRO_SALVAR = 'Não foi possível salvar o produto. Tente novamente.';
const MENSAGEM_ERRO_DISPONIBILIDADE = 'Não foi possível alterar a disponibilidade. Tente novamente.';

@Component({
  selector: 'app-cardapio',
  imports: [
    CurrencyPipe,
    NgIcon,
    CabecalhoPaginaComponent,
    SelectComponent,
    ToggleComponent,
    ModalComponent,
    ProdutoFormComponent,
  ],
  template: `
    <app-cabecalho-pagina
      titulo="Gerenciador de cardápio"
    >
      <button type="button" class="novo" (click)="abrirNovo()">
        <ng-icon name="lucidePlus" /> Novo produto
      </button>
    </app-cabecalho-pagina>

    <section class="area">
      <label class="busca">
        <ng-icon name="lucideSearch" />
        <input
          type="search"
          placeholder="Buscar produto no cardápio"
          [value]="busca()"
          (input)="buscar($event)"
        />
      </label>

      <div class="filtros">
        <app-select rotulo="Categoria" [opcoes]="opcoesFiltro()" [valor]="filtro()" (alterado)="escolherFiltro($event)" />
      </div>

      <div class="lista">
        <div class="cabecalho-lista">
          <span>Produto</span>
          <span>Preço</span>
          <span>Disponibilidade</span>
          <span></span>
        </div>

        @for (p of produtosPaginados(); track p.id) {
          <div class="linha" [class.esgotado]="!p.disponivel">
            <div class="produto">
              <span class="imagem">
                @if (p.imagemUrl) {
                  <img [src]="p.imagemUrl" [alt]="p.nome" />
                } @else {
                  <ng-icon [name]="iconeDe(p)" />
                }
              </span>
              <span class="textos">
                <strong>{{ p.nome }}</strong>
                <small>{{ p.categoria }} · {{ p.descricao }}{{ p.categoria === 'Bebidas' ? ' · estoque: ' + (p.estoque ?? 0) : '' }}</small>
              </span>
            </div>
            <span class="preco">
              @if (ehPizza(p.categoria)) {
                <small>Média {{ p.precosPizza.media | currency: 'BRL' : 'symbol' : '1.2-2' }}</small>
                <small>Grande {{ p.precosPizza.grande | currency: 'BRL' : 'symbol' : '1.2-2' }}</small>
              } @else {
                {{ p.precoUnitario | currency: 'BRL' : 'symbol' : '1.2-2' }}
              }
            </span>
            <app-toggle [ligado]="p.disponivel" (alterado)="alternarDisponivel(p.id)" />
            <button type="button" class="editar" aria-label="Editar produto" (click)="abrirEdicao(p)">
              <ng-icon name="lucidePencil" />
            </button>
          </div>
        } @empty {
          <p class="vazio">{{ carregando() ? 'Carregando produtos...' : 'Nenhum produto encontrado.' }}</p>
        }
      </div>

      <div class="rodape-paginacao">
        <p class="rodape">Exibindo {{ produtosPaginados().length }} de {{ produtosFiltrados().length }} produtos</p>
        <nav class="paginas" aria-label="Paginação">
          <button type="button" [disabled]="pagina() === 1" (click)="irPara(pagina() - 1)" aria-label="Página anterior">
            <ng-icon name="lucideChevronLeft" />
          </button>
          @for (item of paginas(); track $index) {
            @if (item.numero === null) {
              <span class="reticencias">…</span>
            } @else {
              <button type="button" [class.ativa]="item.numero === pagina()" (click)="irPara(item.numero!)">{{ item.numero }}</button>
            }
          }
          <button
            type="button"
            [disabled]="pagina() === totalPaginas()"
            (click)="irPara(pagina() + 1)"
            aria-label="Próxima página"
          >
            <ng-icon name="lucideChevronRight" />
          </button>
        </nav>
      </div>
    </section>

    @if (modalAberto()) {
      <app-modal [titulo]="produtoEditando() ? 'Editar produto' : 'Novo produto'" (fechar)="fecharModal()">
        <app-produto-form
          [produto]="produtoEditando()"
          (salvar)="salvarProduto($event)"
          (cancelar)="fecharModal()"
        />
      </app-modal>
    }
  `,
  styles: `
    .novo {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 52px;
      padding: 0 26px;
      border: none;
      border-radius: 10px;
      background: #7a1b22;
      color: #fff;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .area {
      padding: 0 32px 40px;
    }
    .busca {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 16px;
      height: 56px;
      border-radius: 10px;
      background: #fff;
      color: #8a8a8a;
    }
    .busca input {
      flex: 1;
      border: none;
      outline: none;
      font: inherit;
      font-size: 17px;
      background: transparent;
    }
    .filtros {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 18px 0;
    }
    .filtros app-select {
      width: 260px;
      max-width: 100%;
    }
    .lista {
      border-radius: 12px;
      overflow: hidden;
      background: #fff;
    }
    .cabecalho-lista,
    .linha {
      display: grid;
      grid-template-columns: 1fr 130px 150px 56px;
      align-items: center;
      gap: 36px;
      padding: 1vh 2.5vw;
    }
    .cabecalho-lista {
      background: #7a1b22;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: #fff;
    }
    .linha {
      border-top: 1px solid #efe9df;
    }
    .linha.esgotado {
      opacity: 0.6;
    }
    .produto {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .imagem {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 7vh;
      height: 7vh;
      border-radius: 10px;
      background: #f5f0e8;
      font-size: 3.4vh;
      color: #7a1b22;
      overflow: hidden;
    }
    .imagem img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .textos {
      display: flex;
      flex-direction: column;
    }
    .textos strong {
      font-size: 19px;
    }
    .textos small {
      color: #8a8a8a;
      font-size: 14px;
    }
    .preco {
      font-size: 20px;
      font-weight: 600;
    }
    .preco small {
      display: block;
      font-size: 13px;
      font-weight: 400;
      color: #6b6b6b;
    }
    .editar {
      width: 46px;
      height: 46px;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: #7a1b22;
      font-size: 20px;
      cursor: pointer;
    }
    .editar:hover {
      background: #f5f0e8;
    }
    .vazio {
      margin: 0;
      padding: 24px;
      text-align: center;
      color: #8a8a8a;
    }
    @media (max-width: 767px) {
      app-cabecalho-pagina {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
        padding: 20px 16px 12px;
      }
      app-cabecalho-pagina ::ng-deep h1 {
        font-size: 30px;
      }
      app-cabecalho-pagina ::ng-deep .acoes {
        width: 100%;
      }
      .novo {
        width: 100%;
        justify-content: center;
        height: 48px;
        white-space: nowrap;
      }
      .area {
        padding: 0 16px 24px;
      }
      .busca {
        height: 48px;
      }
      .filtros app-select {
        width: 100%;
      }
      .produto {
        min-width: 0;
        gap: 12px;
      }
      .imagem {
        width: 72px;
        height: 72px;
        font-size: 30px;
      }
      .textos {
        min-width: 0;
      }
      .textos strong {
        font-size: 16px;
      }
      .rodape-paginacao {
        flex-wrap: wrap;
        gap: 12px;
      }
      .cabecalho-lista {
        display: none;
      }
      .linha {
        grid-template-columns: minmax(0, 1fr) auto 56px;
        gap: 12px;
        padding: 14px 16px;
      }
      .linha > .preco {
        display: none;
      }
    }
    .rodape-paginacao {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 14px;
    }
    .paginas {
      display: flex;
      gap: 8px;
    }
    .paginas button {
      min-width: 34px;
      height: 34px;
      border: 1px solid #e0d8cb;
      border-radius: 8px;
      background: #fff;
      color: #2a2a2a;
      font-size: 14px;
      cursor: pointer;
    }
    .paginas button.ativa {
      border-color: #7a1b22;
      background: #7a1b22;
      color: #fff;
    }
    .paginas .reticencias {
      min-width: 34px;
      height: 34px;
      line-height: 34px;
      text-align: center;
      color: #6b6b6b;
    }
    .paginas button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .rodape {
      margin: 12px 0 0;
      font-size: 12px;
      color: #8a8a8a;
    }
  `,
  viewProviders: [
    provideIcons({ lucideCupSoda, lucidePencil, lucidePizza, lucidePlus, lucideSearch, lucideShoppingBag, lucideUtensils, lucideChevronLeft, lucideChevronRight }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardapioComponent {
  private readonly service = inject(CardapioService);
  private readonly snackbar = inject(SnackbarService);

  protected readonly carregando = this.service.carregando;
  protected readonly ehPizza = ehPizza;
  protected readonly busca = signal('');
  protected readonly filtro = signal<FiltroCategoria>('Todos');
  protected readonly modalAberto = signal(false);
  protected readonly produtoEditando = signal<Produto | null>(null);

  protected readonly total = computed(() => this.service.produtos().length);

  protected readonly filtros: { valor: FiltroCategoria; rotulo: string; quantidade: () => number }[] = [
    { valor: 'Todos', rotulo: 'Todos', quantidade: () => this.total() },
    { valor: 'Pizza salgada', rotulo: 'Pizza salgada', quantidade: () => this.contar('Pizza salgada') },
    { valor: 'Pizza doce', rotulo: 'Pizza doce', quantidade: () => this.contar('Pizza doce') },
    { valor: 'Calzone', rotulo: 'Calzone', quantidade: () => this.contar('Calzone') },
    { valor: 'Bebidas', rotulo: 'Bebidas', quantidade: () => this.contar('Bebidas') },
    { valor: 'Bordas Recheadas', rotulo: 'Bordas Recheadas', quantidade: () => this.contar('Bordas Recheadas') },
    { valor: 'Outros', rotulo: 'Outros', quantidade: () => this.contar('Outros') },
  ];

  protected readonly opcoesFiltro = computed(() =>
    this.filtros.map((f) => ({ valor: f.valor, rotulo: f.rotulo })),
  );

  protected readonly pagina = signal(1);
  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.produtosFiltrados().length / TAMANHO_PAGINA)),
  );
  /** No máximo 5 números de página; onde há páginas ocultas entram reticências (numero === null). */
  protected readonly paginas = computed<{ numero: number | null }[]>(() => {
    const total = this.totalPaginas();
    const atual = this.pagina();
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => ({ numero: i + 1 }));
    }
    const inicio = Math.max(2, atual - 1);
    const fim = Math.min(total - 1, atual + 1);
    const itens: { numero: number | null }[] = [{ numero: 1 }];
    if (inicio > 2) {
      itens.push({ numero: null });
    }
    for (let p = inicio; p <= fim; p++) {
      itens.push({ numero: p });
    }
    if (fim < total - 1) {
      itens.push({ numero: null });
    }
    itens.push({ numero: total });
    return itens;
  });
  protected readonly produtosPaginados = computed(() => {
    const inicio = (this.pagina() - 1) * TAMANHO_PAGINA;
    return this.produtosFiltrados().slice(inicio, inicio + TAMANHO_PAGINA);
  });

  protected buscar(evento: Event): void {
    this.busca.set((evento.target as HTMLInputElement).value);
    this.pagina.set(1);
  }

  protected escolherFiltro(valor: string): void {
    this.filtro.set(valor as FiltroCategoria);
    this.pagina.set(1);
  }

  protected irPara(numero: number): void {
    this.pagina.set(Math.min(Math.max(1, numero), this.totalPaginas()));
  }

  protected readonly produtosFiltrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return this.service
      .produtos()
      .filter((p) => this.filtro() === 'Todos' || p.categoria === this.filtro())
      .filter((p) => !termo || p.nome.toLowerCase().includes(termo));
  });

  protected iconeDe(produto: Produto): string {
    const icones: Record<CategoriaProduto, string> = {
      'Pizza salgada': 'lucidePizza',
      'Pizza doce': 'lucidePizza',
      Calzone: 'lucideUtensils',
      Bebidas: 'lucideCupSoda',
      'Bordas Recheadas': 'lucideUtensils',
      Outros: 'lucideShoppingBag',
    };
    return icones[produto.categoria];
  }

  protected alternarDisponivel(id: string): void {
    this.service.alternarDisponivel(id).subscribe({
      error: () => this.snackbar.mostrar(MENSAGEM_ERRO_DISPONIBILIDADE),
    });
  }

  protected abrirNovo(): void {
    this.produtoEditando.set(null);
    this.modalAberto.set(true);
  }

  protected abrirEdicao(produto: Produto): void {
    this.produtoEditando.set(produto);
    this.modalAberto.set(true);
  }

  protected fecharModal(): void {
    this.modalAberto.set(false);
  }

  protected salvarProduto(dados: DadosProduto): void {
    this.service.salvar(this.produtoEditando()?.id ?? null, dados).subscribe({
      next: () => this.fecharModal(),
      error: () => this.snackbar.mostrar(MENSAGEM_ERRO_SALVAR),
    });
  }

  private contar(categoria: Produto['categoria']): number {
    return this.service.produtos().filter((p) => p.categoria === categoria).length;
  }
}

const TAMANHO_PAGINA = 8;
