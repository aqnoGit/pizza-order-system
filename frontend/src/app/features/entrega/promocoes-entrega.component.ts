import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { ChangeDetectionStrategy, Component, inject, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideShoppingBag } from '@ng-icons/lucide';
import { ROTAS } from '../../core/config/caminhos';
import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { ContadorQuantidadeComponent } from '../../shared/contador-quantidade/contador-quantidade.component';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { Promocao, nomeDaCategoria, nomeDoItemDaPromocao } from '../../shared/promocoes/promocao';
import { TituloPaginaComponent } from '../../shared/titulo-pagina/titulo-pagina.component';
import { EntregaService } from './entrega.service';

/** Promoções ativas do delivery: combos e itens com preço especial, para pôr na sacola. */
@Component({
  imports: [TituloPaginaComponent, ContadorQuantidadeComponent, BarraAcaoComponent, MoedaPipe, NgIcon],
  viewProviders: [provideIcons({ lucideShoppingBag })],
  selector: 'app-promocoes-entrega',
  template: `
    <app-titulo-pagina>Promoções</app-titulo-pagina>

    @if (servico.carregandoPromocoes() && servico.promocoes().length === 0) {
      <p class="aviso">Carregando promoções...</p>
    } @else {
      <ul class="lista">
        @for (promocao of servico.promocoes(); track promocao.id) {
          <li class="card">
            <h2>{{ promocao.nome }}</h2>
            <ul class="itens">
              @for (item of promocao.itens; track $index) {
                <li>{{ item.quantidade }}x {{ nomeDoItem(item) }}</li>
              }
            </ul>
            @if (promocao.descricao) {
              <p class="descricao">{{ promocao.descricao }}</p>
            }
            <div class="rodape">
              <span class="precos">
                @if (promocao.precoNormal > promocao.preco) {
                  <s>{{ promocao.precoNormal | moeda }}</s>
                }
                <strong>{{ promocao.preco | moeda }}</strong>
              </span>
              @if (temEscolha(promocao)) {
                <button type="button" class="adicionar" [disabled]="fechada()" (click)="abrirEscolha(promocao)">Adicionar</button>
              } @else if (servico.quantidadePromocao(promocao.id) > 0) {
                <app-contador-quantidade
                  [capsula]="true"
                  [rotulo]="'Quantidade de ' + promocao.nome"
                  [maximo]="fechada() ? servico.quantidadePromocao(promocao.id) : 20"
                  [lixeiraNoMinimo]="true"
                  [quantidade]="servico.quantidadePromocao(promocao.id)"
                  (quantidadeChange)="servico.alterarPromocao(promocao.id, $event - servico.quantidadePromocao(promocao.id))"
                  (remover)="servico.alterarPromocao(promocao.id, -servico.quantidadePromocao(promocao.id))"
                />
              } @else {
                <button type="button" class="adicionar" [disabled]="fechada()" (click)="servico.alterarPromocao(promocao.id, 1)">Adicionar</button>
              }
            </div>
            @if (escolhendo()?.id === promocao.id) {
              <div class="escolha">
                @for (vaga of vagas(); track vaga.chave) {
                  <label class="vaga">
                    <span>{{ vaga.rotulo }}</span>
                    <select [value]="vaga.produtoId" (change)="escolher(vaga.chave, $event)">
                      <option value="" disabled>Escolha</option>
                      @for (opcao of servico.opcoesDaCategoria(vaga.categoria); track opcao.id) {
                        <option [value]="opcao.id">{{ opcao.nome }}</option>
                      }
                    </select>
                  </label>
                }
                <div class="acoes">
                  <button type="button" class="botao-secundario" (click)="escolhendo.set(null)">Cancelar</button>
                  <button type="button" class="botao-confirmar" [disabled]="!escolhaCompleta()" (click)="confirmarEscolha(promocao)">Confirmar</button>
                </div>
              </div>
            }
          </li>
        } @empty {
          <li class="aviso">Nenhuma promoção no momento.</li>
        }
      </ul>
    }

    @if (servico.quantidadeTotal() > 0 && funcionamento.aberta() !== false) {
      <app-barra-acao rotulo="Ver sacola" (acionar)="verSacola()">
        <span class="sacola">
          <ng-icon name="lucideShoppingBag" />
          <span class="sacola-texto">Ver sacola · {{ servico.quantidadeTotal() }}</span>
          <span>{{ servico.subtotal() | moeda }}</span>
        </span>
      </app-barra-acao>
    }
  `,
  styles: `
    :host { display: block; padding-bottom: 96px; }
    .aviso { color: #6b6b6b; list-style: none; }
    .lista { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
    .card {
      display: flex; flex-direction: column; gap: 8px; padding: 16px; border: 1px solid #ece6da; border-radius: 16px;
      background: #fff;
    }
    h2 { margin: 0; font-family: var(--fonte-titulo, serif); font-size: 21px; font-weight: 400; }
    .itens { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; color: #4a4a4a; font-size: 15px; }
    .descricao { margin: 0; color: #8a8a8a; font-size: 14px; }
    .rodape { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 6px; }
    .precos { display: inline-flex; align-items: baseline; gap: 8px; }
    .precos s { color: #8a8a8a; font-size: 14px; }
    .precos strong { color: var(--cor-marca, #5c1616); font-size: 20px; }
    .adicionar:disabled { opacity: 0.45; cursor: default; }
    .adicionar {
      height: 36px; padding: 0 18px; border: 0; border-radius: 999px; background: var(--cor-marca, #5c1616);
      color: #fff; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer;
    }
    .escolha { display: grid; gap: 10px; padding-top: 12px; border-top: 1px solid #f2ede5; }
    .vaga { display: grid; gap: 4px; font-size: 14px; color: #6b6b6b; }
    .vaga select {
      height: 44px; padding: 0 12px; border: 1px solid #e0d8cb; border-radius: 10px; background: #fff;
      font: inherit; font-size: 15px; color: #2a2a2a;
    }
    .acoes { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .acoes button { height: 44px; }
    .acoes button:disabled { opacity: 0.5; cursor: not-allowed; }
    .sacola { display: flex; align-items: center; gap: 10px; width: 100%; }
    .sacola-texto { flex: 1; text-align: left; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromocoesEntregaComponent {
  protected readonly servico = inject(EntregaService);
  protected readonly funcionamento = inject(FuncionamentoService);
  protected readonly fechada = computed(() => this.funcionamento.aberta() === false);
  private readonly router = inject(Router);
  protected readonly nomeDoItem = nomeDoItemDaPromocao;

  /** Promoção com itens "à escolha" aberta para o cliente escolher os sabores. */
  protected readonly escolhendo = signal<Promocao | null>(null);
  private readonly escolhidos = signal<Record<string, string>>({});

  /** Uma vaga por unidade de cada item à escolha: "Pizza salgada M (1)", "Pizza salgada M (2)". */
  protected readonly vagas = computed(() => {
    const promocao = this.escolhendo();
    if (!promocao) {
      return [];
    }
    return promocao.itens.flatMap((item, posicao) =>
      item.generico
        ? Array.from({ length: item.quantidade }, (_, unidade) => {
            const chave = `${posicao}-${unidade}`;
            const nome = nomeDaCategoria(item.categoria, item.tamanho);
            return {
              chave,
              posicao,
              categoria: item.categoria,
              rotulo: item.quantidade > 1 ? `${nome} (${unidade + 1})` : nome,
              produtoId: this.escolhidos()[chave] ?? '',
            };
          })
        : [],
    );
  });
  protected readonly escolhaCompleta = computed(() => this.vagas().every((vaga) => vaga.produtoId !== ''));

  constructor() {
    this.servico.carregarPromocoes(true);
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
  }

  protected temEscolha(promocao: Promocao): boolean {
    return promocao.itens.some((item) => item.generico);
  }

  protected abrirEscolha(promocao: Promocao): void {
    this.escolhidos.set({});
    this.escolhendo.set(promocao);
  }

  protected escolher(chave: string, evento: Event): void {
    const produtoId = (evento.target as HTMLSelectElement).value;
    this.escolhidos.update((atual) => ({ ...atual, [chave]: produtoId }));
  }

  protected confirmarEscolha(promocao: Promocao): void {
    if (!this.escolhaCompleta()) {
      return;
    }
    const porPosicao = new Map<number, string[]>();
    for (const vaga of this.vagas()) {
      porPosicao.set(vaga.posicao, [...(porPosicao.get(vaga.posicao) ?? []), vaga.produtoId]);
    }
    this.servico.adicionarPromocaoComEscolhas(
      promocao.id,
      [...porPosicao.entries()].map(([posicao, produtoIds]) => ({ posicao, produtoIds })),
    );
    this.escolhendo.set(null);
  }

  protected verSacola(): void {
    this.router.navigateByUrl(ROTAS.entrega.finalizar);
  }
}
