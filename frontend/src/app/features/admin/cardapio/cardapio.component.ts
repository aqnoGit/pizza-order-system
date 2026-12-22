import { TaxaEntregaComponent } from './taxa-entrega.component';
import {
  afterNextRender,
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  createComponent,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { CardapioImpressaoComponent } from './impressao/cardapio-impressao.component';
import {
  lucideCupSoda,
  lucidePizza,
  lucidePlus,
  lucidePrinter,
  lucideSearch,
  lucideShoppingBag,
  lucideUtensils,
  lucideChevronLeft,
  lucideChevronRight,
} from '@ng-icons/lucide';
import { ToggleComponent } from '../../../shared/admin-ui/toggle.component';
import { SelectComponent } from '../../../shared/admin-ui/select.component';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { TabelaAdminComponent } from '../../../shared/admin-ui/tabela-admin.component';
import { PaginacaoComponent } from '../../../shared/admin-ui/paginacao.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { CardapioService, CategoriaProduto, DadosProduto, Produto, ehPizza } from './cardapio.service';
import { ProdutoFormComponent } from './produto-form.component';

type FiltroCategoria = 'Todos' | CategoriaProduto;

const MENSAGEM_ERRO_SALVAR = 'Não foi possível salvar o produto. Tente novamente.';
const MENSAGEM_ERRO_DISPONIBILIDADE = 'Não foi possível alterar a disponibilidade. Tente novamente.';

@Component({
  selector: 'app-cardapio',
  imports: [TaxaEntregaComponent, 
    CurrencyPipe,
    NgIcon,
    CabecalhoPaginaComponent,
    SelectComponent,
    ToggleComponent,
    TabelaAdminComponent,
    PaginacaoComponent,
    ModalComponent,
    ProdutoFormComponent,
  ],
  template: `
    <app-cabecalho-pagina
      titulo="Gerenciador de cardápio"
      subtitulo="Produtos, preços e disponibilidade"
    >
      <app-taxa-entrega />
      <button type="button" class="exportar" (click)="exportar()">
        <ng-icon name="lucidePrinter" aria-hidden="true" /> Exportar
      </button>
    </app-cabecalho-pagina>

    <section class="area">
      <!-- Busca, filtro de categoria e "Novo produto" na mesma linha. -->
      <div class="filtros">
        <label class="busca">
          <ng-icon name="lucideSearch" />
          <input
            type="search"
            placeholder="Buscar produto no cardápio"
            aria-label="Buscar produto no cardápio"
            [value]="busca()"
            (input)="buscar($event)"
          />
        </label>
        <app-select rotulo="Categoria" [opcoes]="opcoesFiltro()" [valor]="filtro()" (alterado)="escolherFiltro($event)" />
        <button type="button" class="novo" (click)="abrirNovo()">
          <ng-icon name="lucidePlus" /> Novo produto
        </button>
      </div>

      <app-tabela-admin #tabela [colunas]="colunas" [larguras]="larguras" [style.height.px]="alturaTabela()">
        @for (p of produtosPaginados(); track p.id) {
          <tr [class.esgotado]="!p.disponivel">
            <td>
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
                  <small class="preco-celular">
                    @if (ehPizza(p.categoria)) {
                      Média {{ p.precosPizza.media | currency: 'BRL' : 'symbol' : '1.2-2' }} · Grande {{ p.precosPizza.grande | currency: 'BRL' : 'symbol' : '1.2-2' }}
                    } @else {
                      {{ p.precoUnitario | currency: 'BRL' : 'symbol' : '1.2-2' }}
                    }
                  </small>
                  <small>{{ p.categoria }} · {{ p.descricao }}{{ p.categoria === 'Bebidas' ? ' · estoque: ' + (p.estoque ?? 0) : '' }}</small>
                </span>
              </div>
            </td>
            <td>
              <span class="preco">
                @if (ehPizza(p.categoria)) {
                  <small>Média {{ p.precosPizza.media | currency: 'BRL' : 'symbol' : '1.2-2' }}</small>
                  <small>Grande {{ p.precosPizza.grande | currency: 'BRL' : 'symbol' : '1.2-2' }}</small>
                } @else {
                  {{ p.precoUnitario | currency: 'BRL' : 'symbol' : '1.2-2' }}
                }
              </span>
            </td>
            <td><app-toggle [ligado]="p.disponivel" [rotuloLigado]="''" (alterado)="alternarDisponivel(p.id)" /></td>
            <td>
              <button type="button" class="editar" [attr.aria-label]="'Editar ' + p.nome" (click)="abrirEdicao(p)">Editar</button>
            </td>
          </tr>
        } @empty {
          <tr>
            <td colspan="4" class="vazio">{{ carregando() ? 'Carregando produtos...' : 'Nenhum produto encontrado.' }}</td>
          </tr>
        }
        @for (_ of linhasVazias(); track $index) {
          <tr class="linha-vazia" aria-hidden="true">
            <td><div class="produto"><span class="imagem"></span></div></td>
            <td>&nbsp;</td>
            <td><span class="chave-vazia"></span></td>
            <td>&nbsp;</td>
          </tr>
        }
      </app-tabela-admin>

      <app-paginacao
        [rotulo]="'Exibindo ' + produtosPaginados().length + ' de ' + produtosFiltrados().length + ' produtos'"
        [pagina]="pagina()"
        [totalPaginas]="totalPaginas()"
        (mudarPagina)="irPara($event)"
      />
      <div class="espaco-final"></div>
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
    .exportar {
      display: inline-flex; align-items: center; gap: 8px; flex: none; height: 44px; padding: 0 18px;
      border: 1px solid #d9d0c2; border-radius: 10px; background: #fff; color: #2a2a2a; font: inherit;
      font-size: 14px; font-weight: 600; cursor: pointer;
    }
    .exportar:hover { border-color: #c9bba9; background: var(--creme, #f6f1ea); }
    .novo {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      flex: none;
      height: 44px;
      padding: 0 18px;
      border: none;
      border-radius: 10px;
      background: var(--vinho, #5c1616);
      color: #fff;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      width: 100%;
      box-sizing: border-box;
    }
    .area {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      padding: 0 32px;
    }
    /* Espaço no fim da página: o padding de baixo é ignorado quando a área transborda a altura da tela. */
    .espaco-final {
      flex: none;
      height: 32px;
    }
    .busca {
      display: flex;
      flex: 1 1 320px;
      align-items: center;
      gap: 10px;
      padding: 0 14px;
      height: 44px;
      box-sizing: border-box;
      border: 1px solid #e5dccd;
      border-radius: 10px;
      background: #fff;
      color: #8a8a8a;
    }
    .busca:focus-within {
      border-color: var(--vinho, #5c1616);
    }
    .busca input {
      flex: 1;
      border: none;
      outline: none;
      font: inherit;
      font-size: 14px;
      background: transparent;
    }
    .filtros {
      display: flex;
      flex: none;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 12px;
      margin: 0 0 18px;
    }
    .filtros app-select {
      width: 260px;
      max-width: 100%;
    }
    tr.esgotado {
      opacity: 0.6;
    }
    app-toggle {
      flex-direction: row;
      gap: 10px;
      --toggle-largura: 38px;
      --toggle-altura: 22px;
    }
    app-tabela-admin ::ng-deep tbody td {
      padding-top: 1vh;
      padding-bottom: 1vh;
    }
    app-tabela-admin ::ng-deep .rolagem {
      overflow: visible;
    }
    app-tabela-admin {
      flex: none;
    }
    app-tabela-admin ::ng-deep .cartao {
      flex: 1 1 auto;
      min-height: 0;
    }
    tr.linha-vazia {
      visibility: hidden;
    }
    .chave-vazia {
      display: inline-block;
      width: 54px;
      height: 3vh;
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
      width: 4vh;
      height: 4vh;
      border-radius: 10px;
      background: #f5f0e8;
      font-size: 2.6vh;
      color: var(--vinho, #5c1616);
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
      font-size: 16px;
    }
    .preco-celular {
      display: none;
    }
    .textos small {
      color: #8a8a8a;
      font-size: 14px;
    }
    .preco {
      font-size: 16px;
      font-weight: 600;
    }
    .preco small {
      display: block;
      font-size: 13px;
      font-weight: 400;
      color: #6b6b6b;
    }
    .editar {
      height: 32px;
      padding: 0 12px;
      border: 1px solid transparent;
      border-radius: 8px;
      background: transparent;
      color: var(--vinho, #5c1616);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .editar:hover {
      border-color: var(--areia, #ede5da);
      background: var(--creme, #f6f1ea);
    }
    .vazio {
      margin: 0;
      padding: 24px;
      text-align: center;
      color: #8a8a8a;
    }
    @media (max-width: 767px) {
      app-tabela-admin ::ng-deep table {
        min-width: 0;
      }
      app-tabela-admin ::ng-deep thead th:nth-child(2),
      app-tabela-admin ::ng-deep tbody td:nth-child(2),
      app-tabela-admin ::ng-deep thead th:nth-child(3),
      app-tabela-admin ::ng-deep tbody td:nth-child(3) {
        display: none;
      }
      app-tabela-admin ::ng-deep tbody td:last-child {
        width: 56px;
        text-align: right;
      }
      .preco-celular {
        display: block;
      }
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
        align-items: center;
      }
      /* Exportar ocupa o resto da linha ao lado da taxa. */
      .exportar {
        flex: 1;
        justify-content: center;
        height: 48px;
      }
      .novo {
        width: 100%;
        justify-content: center;
        height: 48px;
        white-space: nowrap;
      }
      .area {
        padding: 0 16px;
      }
      .busca {
        flex-basis: 100%;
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
  `,
  viewProviders: [
    provideIcons({ lucideCupSoda, lucidePizza, lucidePlus, lucidePrinter, lucideSearch, lucideShoppingBag, lucideUtensils, lucideChevronLeft, lucideChevronRight }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardapioComponent {
  protected readonly colunas = ['Produto', 'Preço', 'Status', ''];
  protected readonly larguras = ['58%', '20%', '12%', '10%'];

  private readonly service = inject(CardapioService);


  /**
   * Monta o cardápio físico (A4) fora da vista e abre a impressão do navegador por cima desta tela
   * (no celular, baixa o PDF).
   * Cancelando ou salvando, a pessoa continua aqui no Cardápio.
   */
  protected exportar(): void {
    // Se o aparelho não avisou que a impressão fechou, um novo clique recomeça do zero.
    this.encerrarImpressao?.();
    const impressao = createComponent(CardapioImpressaoComponent, { environmentInjector: this.injetor });
    // Celular (toque, sem mouse): baixa o PDF em vez de abrir a impressão.
    const celular = matchMedia('(hover: none) and (pointer: coarse)').matches;
    impressao.setInput('modo', celular ? 'pdf' : 'imprimir');
    this.aplicacao.attachView(impressao.hostView);
    document.body.appendChild(impressao.location.nativeElement);
    // Na impressão, só o cardápio aparece (regra em styles.scss).
    document.body.classList.add('imprimindo-cardapio');
    impressao.instance.naoCouberam.subscribe((paginas) => {
      if (paginas.length > 0) {
        this.snackbar.mostrar(`Não coube tudo na página ${paginas.join(' e ')} do cardápio: a parte de baixo sai cortada.`);
      }
    });
    this.encerrarImpressao = () => {
      this.encerrarImpressao = undefined;
      document.body.classList.remove('imprimindo-cardapio');
      this.aplicacao.detachView(impressao.hostView);
      impressao.destroy();
      };
    impressao.instance.falhou.subscribe(() => this.snackbar.mostrar('Não foi possível gerar o PDF do cardápio.'));
    impressao.instance.terminou.subscribe(() => this.encerrarImpressao?.());
  }
  private encerrarImpressao?: () => void;
  private readonly snackbar = inject(SnackbarService);
  private readonly aplicacao = inject(ApplicationRef);
  private readonly injetor = inject(EnvironmentInjector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tabela = viewChild.required<ElementRef<HTMLElement>>('tabela');

  /** Quantas linhas cabem na altura disponível da tela; a paginação segue esse número. */
  protected readonly tamanhoPagina = signal(TAMANHO_PAGINA);

  /** Altura da tabela: o espaço que sobra da tela abaixo dela, descontada a paginação. */
  protected readonly alturaTabela = signal<number | null>(null);

  constructor() {
    afterNextRender(() => {
      const host = this.tabela().nativeElement;
      const medir = () => {
        const paginacao = host.parentElement?.querySelector('app-paginacao') as HTMLElement | null;
        const reserva = (paginacao?.getBoundingClientRect().height ?? 0) + 14 + 24;
        const disponivel = Math.max(0, window.innerHeight - host.getBoundingClientRect().top - reserva);
        this.alturaTabela.set(Math.round(disponivel));

        const cabecalho = host.querySelector('thead')?.getBoundingClientRect().height ?? 0;
        const linha = host.querySelector<HTMLElement>('tbody tr:not(.linha-vazia)');
        const alturaLinha = linha?.getBoundingClientRect().height || 64;
        this.tamanhoPagina.set(Math.max(1, Math.floor((disponivel - cabecalho) / alturaLinha)));
        this.pagina.update((p) => Math.min(p, this.totalPaginas()));
      };
      const observador = new ResizeObserver(medir);
      observador.observe(document.documentElement);
      medir();
      this.destroyRef.onDestroy(() => observador.disconnect());
    });
  }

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
    Math.max(1, Math.ceil(this.produtosFiltrados().length / this.tamanhoPagina())),
  );
  protected readonly produtosPaginados = computed(() => {
    const tamanho = this.tamanhoPagina();
    const inicio = (this.pagina() - 1) * tamanho;
    return this.produtosFiltrados().slice(inicio, inicio + tamanho);
  });

  /** Linhas invisíveis para toda página ter o mesmo tamanho, mesmo com menos produtos. */
  protected readonly linhasVazias = computed(() =>
    Array.from({ length: this.tamanhoPagina() - Math.max(1, this.produtosPaginados().length) }, (_, i) => i),
  );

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
