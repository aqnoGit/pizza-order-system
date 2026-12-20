import { ChangeDetectionStrategy, Component, computed, input, OnInit, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { CampoValorComponent } from '../../../shared/admin-ui/campo-valor.component';
import { SelectComponent } from '../../../shared/admin-ui/select.component';
import { CampoBuscaComponent } from '../../../shared/escolha/campo-busca.component';
import { ListaOpcoesComponent, OpcaoLista } from '../../../shared/escolha/lista-opcoes.component';
import { SeletorTamanhoComponent } from '../../../shared/escolha/seletor-tamanho.component';
import { ContadorQuantidadeComponent } from '../../../shared/contador-quantidade/contador-quantidade.component';
import { MoedaPipe } from '../../../shared/moeda.pipe';
import { Promocao, nomeDaCategoria } from '../../../shared/promocoes/promocao';
import { lerValorEmReais } from '../../../shared/util/texto';
import { Produto } from '../cardapio/cardapio.service';
import { DadosPromocao } from './promocoes.service';

type Tamanho = 'MEDIA' | 'GRANDE';

/** Id da opção "Qualquer sabor": o item vira genérico e o cliente escolhe o sabor. */
const QUALQUER = '*';

function precoDe(produto: Produto, tamanho: Tamanho | null): number {
  if (tamanho) {
    return (tamanho === 'GRANDE' ? produto.precosPizza.grande : produto.precosPizza.media) ?? 0;
  }
  return produto.precoUnitario ?? 0;
}

interface LinhaForm {
  chave: number;
  /** Sabor certo; nulo quando o cliente escolhe o sabor na categoria. */
  produtoId: string | null;
  categoria: string | null;
  /** Só pizzas têm tamanho (M ou G). */
  tamanho: Tamanho | null;
  quantidade: number;
}

/** Formulário da promoção: nome, itens (um só = desconto no item; vários = combo) e o preço fechado. */
@Component({
  selector: 'app-promocao-form',
  imports: [CampoValorComponent, ContadorQuantidadeComponent, MoedaPipe, NgIcon, SelectComponent, SeletorTamanhoComponent, CampoBuscaComponent, ListaOpcoesComponent],
  viewProviders: [provideIcons({ lucidePlus, lucideTrash2 })],
  template: `
    <form class="form" (submit)="enviar($event)">
      <label class="campo">
        <span>Nome</span>
        <input maxlength="80" placeholder="Ex.: Combo família" [value]="nome()" (input)="nome.set(texto($event))" />
      </label>

      <label class="campo">
        <span>Descrição (opcional)</span>
        <textarea rows="2" maxlength="255" [value]="descricao()" (input)="descricao.set(texto($event))"></textarea>
      </label>

      <section class="bloco-itens">
        <span class="titulo-bloco">Adicionar itens</span>
        <app-select rotulo="Tipo" [opcoes]="opcoesTipo()" [valor]="categoriaAtual() ?? ''" (alterado)="escolherTipo($event)" />
        @if (categoriaAtual(); as tipo) {
          @if (categoriaEhPizza(tipo)) {
            <app-seletor-tamanho [(tamanho)]="tamanhoPizza" />
            <app-campo-busca rotulo="Buscar sabor" [(valor)]="busca" />
            <app-lista-opcoes
              class="opcoes"
              [opcoes]="saboresDaPizza()"
              [selecionados]="saborEscolhido() ? [saborEscolhido()!] : []"
              textoVazio="Nenhum sabor encontrado."
              (escolher)="saborEscolhido.set($event)"
            />
            <button type="button" class="botao-adicionar" [disabled]="!saborEscolhido()" (click)="adicionarPizza(tipo)">
              <ng-icon name="lucidePlus" /> Adicionar
            </button>
          } @else {
            <ul class="produtos">
              @for (opcao of produtosDoTipo(); track opcao.id) {
                <li class="produto">
                  <span class="nome-produto" [class.qualquer]="opcao.id === QUALQUER">{{ opcao.nome }}</span>
                  <app-contador-quantidade
                    [capsula]="true"
                    [rotulo]="'Quantidade de ' + opcao.nome"
                    [minimo]="0"
                    [maximo]="20"
                    [quantidade]="quantidadeDe(opcao.id, tipo)"
                    (quantidadeChange)="definirQuantidade(opcao.id, tipo, $event)"
                  />
                </li>
              }
            </ul>
          }
        }
      </section>

      <section class="bloco-itens">
        <span class="titulo-bloco">Itens</span>
        @for (linha of linhas(); track linha.chave) {
          <div class="escolhido">
            <span class="nome-escolhido">{{ nomeDaLinha(linha) }}</span>
            <app-contador-quantidade
              [capsula]="true"
              [rotulo]="'Quantidade de ' + nomeDaLinha(linha)"
              [minimo]="1"
              [maximo]="20"
              [quantidade]="linha.quantidade"
              (quantidadeChange)="alterar(linha.chave, { quantidade: $event })"
            />
            <button type="button" class="remover" [attr.aria-label]="'Remover ' + nomeDaLinha(linha)" (click)="remover(linha.chave)">
              <ng-icon name="lucideTrash2" />
            </button>
          </div>
        } @empty {
          <p class="sem-itens">Nenhum item adicionado.</p>
        }
      </section>

      <div class="precos">
        <div class="normal">
          <span>Preço normal</span>
          <strong>{{ precoNormal() | moeda }}</strong>
        </div>
        <app-campo-valor rotulo="Preço promocional" [obrigatorio]="true" [valor]="precoTexto()" (alterado)="precoTexto.set($event)" />
      </div>
      @if (economia() > 0) {
        <p class="economia">O cliente economiza {{ economia() | moeda }}.</p>
      } @else if (preco() !== null && precoNormal() > 0) {
        <p class="aviso">O preço promocional não está abaixo do preço normal.</p>
      }

      <div class="rodape">
        <button type="button" class="botao-secundario" (click)="cancelar.emit()">Cancelar</button>
        <button type="submit" class="botao-confirmar" [disabled]="!podeSalvar()">
          Salvar
        </button>
      </div>
    </form>
  `,
  styles: `
    .form { display: flex; flex-direction: column; gap: 16px; }
    .campo { display: flex; flex-direction: column; gap: 6px; font-size: 14px; color: #6b6b6b; }
    input, select, textarea {
      padding: 11px 14px; border: 1px solid #e0d8cb; border-radius: 10px; background: #fff;
      font: inherit; font-size: 15px; color: #2a2a2a;
    }
    input:focus, select:focus, textarea:focus { outline: none; border-color: var(--vinho, #5c1616); }
    .bloco-itens { display: flex; flex-direction: column; gap: 10px; }
    .opcoes { overflow: hidden; border: 1px solid #ede5da; border-radius: 10px; }
    .botao-adicionar {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 44px; border: 1px solid var(--vinho, #5c1616);
      border-radius: 10px; background: #fff; color: var(--vinho, #5c1616); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
    }
    .botao-adicionar:disabled { opacity: 0.45; cursor: not-allowed; }
    .produtos {
      margin: 0; padding: 0; list-style: none; border: 1px solid #ede5da; border-radius: 10px; background: #fff;
    }
    .produto { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 6px 8px 6px 14px; box-sizing: border-box; }
    .produto + .produto { border-top: 1px solid #f2ede5; }
    .nome-produto { flex: 1; min-width: 0; font-size: 15px; color: #2a2a2a; }
    .nome-produto.qualquer { font-weight: 600; }
    .titulo-bloco { font-size: 14px; color: #6b6b6b; }
    .escolhido {
      display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 14px; border: 1px solid #e5ddd3;
      border-radius: 10px; background: #fff;
    }
    .nome-escolhido { flex: 1; min-width: 0; font-size: 15px; font-weight: 600; color: #2a2a2a; }
    .sem-itens {
      margin: 0; padding: 12px 14px; border: 1px dashed #e0d8cb; border-radius: 10px; color: #8a8178; font-size: 14px;
    }
    .remover {
      display: inline-grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: 50%;
      background: transparent; color: #8a8178; font-size: 16px; cursor: pointer;
    }
    .remover:hover { background: var(--creme, #f6f1ea); color: var(--vinho, #5c1616); }
    .precos { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: stretch; }
    .normal {
      display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 8px 12px;
      border-radius: 8px; background: var(--creme, #f6f1ea);
    }
    .normal span { font-size: 12px; color: #6b6b6b; }
    .normal strong { font-size: 19px; color: #6b6259; text-decoration: line-through; text-decoration-thickness: 1px; }
    .economia { margin: -6px 0 0; color: #3f6b48; font-size: 14px; font-weight: 600; }
    .aviso { margin: -6px 0 0; color: #b3261e; font-size: 14px; }
    .rodape { display: flex; justify-content: flex-end; gap: 10px; margin-top: 4px; }
    /* Cancelar e Salvar do mesmo tamanho. */
    .rodape button { min-width: 120px; height: 44px; padding: 0 20px; border-radius: 10px; font-size: 15px; }
    .rodape button:disabled { opacity: 0.5; cursor: not-allowed; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromocaoFormComponent implements OnInit {
  readonly promocao = input<Promocao | null>(null);
  readonly produtos = input.required<Produto[]>();
  readonly salvar = output<DadosPromocao>();
  readonly cancelar = output<void>();

  protected readonly nome = signal('');
  protected readonly descricao = signal('');
  protected readonly precoTexto = signal('');
  protected readonly linhas = signal<LinhaForm[]>([]);
  private proximaChave = 0;

  /** Produtos que podem entrar numa promoção (sem bordas), agrupados por categoria. */
  protected readonly grupos = computed(() => {
    const grupos = new Map<string, Produto[]>();
    for (const produto of this.produtos()) {
      if (produto.categoria === 'Bordas Recheadas') {
        continue;
      }
      grupos.set(produto.categoria, [...(grupos.get(produto.categoria) ?? []), produto]);
    }
    const ordem = ['Pizza salgada', 'Pizza doce', 'Calzone', 'Bebidas', 'Outros'];
    const posicao = (categoria: string) => (ordem.indexOf(categoria) + ordem.length + 1) % (ordem.length + 1);
    return [...grupos.entries()].sort(([a], [b]) => posicao(a) - posicao(b)).map(([categoria, produtos]) => ({
      categoria,
      produtos: produtos.sort((a, b) => a.nome.localeCompare(b.nome)),
    }));
  });

  protected readonly QUALQUER = QUALQUER;
  protected readonly categoria = signal<string | null>(null);
  protected readonly opcoesTipo = computed(() => this.grupos().map((grupo) => ({ valor: grupo.categoria, rotulo: grupo.categoria })));
  protected readonly busca = signal('');
  protected readonly saborEscolhido = signal<string | null>(null);

  /** Pizza: "Qualquer sabor" e os sabores da categoria, filtrados pela busca. */
  protected readonly saboresDaPizza = computed<OpcaoLista[]>(() => {
    const termo = this.busca().trim().toLowerCase();
    const sabores = this.produtosDaCategoria()
      .filter((produto) => produto.nome.toLowerCase().includes(termo))
      .map((produto) => ({ id: produto.id, nome: produto.nome }));
    return termo ? sabores : [{ id: QUALQUER, nome: 'Qualquer sabor' }, ...sabores];
  });

  /** Outros tipos: "Qualquer sabor/bebida" e os produtos, cada um com o contador. */
  protected readonly produtosDoTipo = computed<OpcaoLista[]>(() => {
    const tipo = this.categoriaAtual();
    if (!tipo) {
      return [];
    }
    return [
      { id: QUALQUER, nome: this.rotuloQualquer(tipo) },
      ...this.produtosDaCategoria().map((produto) => ({ id: produto.id, nome: produto.nome })),
    ];
  });
  protected readonly categoriaAtual = computed(() => this.categoria() ?? this.grupos()[0]?.categoria ?? null);
  protected readonly produtosDaCategoria = computed(
    () => this.grupos().find((grupo) => grupo.categoria === this.categoriaAtual())?.produtos ?? [],
  );
  /** Tamanho das pizzas adicionadas agora (escolhido uma vez, acima da lista). */
  protected readonly tamanhoPizza = signal<Tamanho>('MEDIA');


  protected categoriaEhPizza(categoria: string): boolean {
    return /^pizza/i.test(categoria);
  }

  protected readonly preco = computed(() => lerValorEmReais(this.precoTexto()));

  /** Item genérico conta pelo sabor disponível mais barato (igual ao servidor). */
  protected readonly precoNormal = computed(() =>
    this.linhas().reduce((soma, linha) => {
      const candidatos = linha.produtoId
        ? this.produtos().filter((item) => item.id === linha.produtoId)
        : this.produtos().filter((item) => item.categoria === linha.categoria && item.disponivel);
      const precos = candidatos.map((produto) => precoDe(produto, linha.tamanho)).filter((preco) => preco > 0);
      return precos.length > 0 ? soma + Math.min(...precos) * linha.quantidade : soma;
    }, 0),
  );

  protected readonly economia = computed(() => {
    const preco = this.preco();
    return preco === null ? 0 : Math.round((this.precoNormal() - preco) * 100) / 100;
  });

  protected readonly podeSalvar = computed(
    () =>
      this.nome().trim().length > 0 &&
      (this.preco() ?? 0) > 0 &&
      this.linhas().length > 0 &&
      this.linhas().every((linha) => !!linha.produtoId || !!linha.categoria),

  );

  ngOnInit(): void {
    const promocao = this.promocao();
    if (!promocao) {
      return;
    }
    this.nome.set(promocao.nome);
    this.descricao.set(promocao.descricao ?? '');
    this.precoTexto.set(promocao.preco.toFixed(2).replace('.', ','));
    this.linhas.set(
      promocao.itens.map((item) => ({
        chave: this.proximaChave++,
        produtoId: item.produtoId,
        categoria: item.generico ? item.categoria : null,
        tamanho: item.tamanho,
        quantidade: item.quantidade,
      })),
    );
  }

  protected texto(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  /** "Pizza Calabresa G", "Calzone Calpira", "Refrigerante 2L". */
  protected nomeDaLinha(linha: LinhaForm): string {
    if (!linha.produtoId) {
      return `${nomeDaCategoria(linha.categoria, linha.tamanho)} à escolha`;
    }
    const produto = this.produtos().find((item) => item.id === linha.produtoId);
    if (!produto) {
      return 'Item removido do cardápio';
    }
    if (linha.tamanho) {
      return `Pizza ${produto.nome} ${linha.tamanho === 'GRANDE' ? 'G' : 'M'}`;
    }
    return produto.categoria === 'Calzone' && !/^calzone\b/i.test(produto.nome) ? `Calzone ${produto.nome}` : produto.nome;
  }

  protected escolherTipo(categoria: string): void {
    this.categoria.set(categoria);
    this.saborEscolhido.set(null);
    this.busca.set('');
  }

  protected rotuloQualquer(categoria: string): string {
    return /bebida/i.test(categoria) ? 'Qualquer bebida' : 'Qualquer sabor';
  }

  /** Pizza escolhida (ou "Qualquer sabor") no tamanho marcado; se já está na promoção, soma 1. */
  protected adicionarPizza(categoria: string): void {
    const escolhido = this.saborEscolhido();
    if (!escolhido) {
      return;
    }
    const item = this.itemDe(escolhido, categoria, this.tamanhoPizza());
    const existente = this.linhaDe(item);
    if (existente) {
      this.alterar(existente.chave, { quantidade: Math.min(existente.quantidade + 1, 20) });
    } else {
      this.linhas.update((lista) => [...lista, { chave: this.proximaChave++, ...item, quantidade: 1 }]);
    }
    this.saborEscolhido.set(null);
    this.busca.set('');
  }

  protected quantidadeDe(id: string, categoria: string): number {
    return this.linhaDe(this.itemDe(id, categoria, null))?.quantidade ?? 0;
  }

  /** Contador dos outros tipos: 0 tira o item da promoção. */
  protected definirQuantidade(id: string, categoria: string, quantidade: number): void {
    const item = this.itemDe(id, categoria, null);
    const existente = this.linhaDe(item);
    if (!existente) {
      if (quantidade > 0) {
        this.linhas.update((lista) => [...lista, { chave: this.proximaChave++, ...item, quantidade }]);
      }
      return;
    }
    if (quantidade <= 0) {
      this.remover(existente.chave);
    } else {
      this.alterar(existente.chave, { quantidade });
    }
  }

  private itemDe(id: string, categoria: string, tamanho: Tamanho | null): Pick<LinhaForm, 'produtoId' | 'categoria' | 'tamanho'> {
    return id === QUALQUER ? { produtoId: null, categoria, tamanho } : { produtoId: id, categoria: null, tamanho };
  }

  private linhaDe(item: Pick<LinhaForm, 'produtoId' | 'categoria' | 'tamanho'>): LinhaForm | undefined {
    return this.linhas().find(
      (linha) => linha.produtoId === item.produtoId && linha.categoria === item.categoria && linha.tamanho === item.tamanho,
    );
  }

  protected remover(chave: number): void {
    this.linhas.update((lista) => lista.filter((linha) => linha.chave !== chave));
  }

  protected alterar(chave: number, mudanca: Partial<LinhaForm>): void {
    this.linhas.update((lista) => lista.map((linha) => (linha.chave === chave ? { ...linha, ...mudanca } : linha)));
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    if (!this.podeSalvar()) {
      return;
    }
    this.salvar.emit({
      nome: this.nome().trim(),
      descricao: this.descricao().trim() || null,
      preco: this.preco() ?? 0,
      itens: this.linhas().map((linha) => ({
        produtoId: linha.produtoId,
        categoria: linha.produtoId ? null : linha.categoria,
        tamanho: linha.tamanho,
        quantidade: linha.quantidade,
      })),
    });
  }
}
