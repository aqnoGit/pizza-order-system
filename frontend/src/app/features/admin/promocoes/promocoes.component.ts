import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePencil, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { ToggleComponent } from '../../../shared/admin-ui/toggle.component';
import { MoedaPipe } from '../../../shared/moeda.pipe';
import { Promocao, resumoDaPromocao } from '../../../shared/promocoes/promocao';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { CardapioService } from '../cardapio/cardapio.service';
import { PromocaoFormComponent } from './promocao-form.component';
import { DadosPromocao, PromocoesService } from './promocoes.service';

/** Gestão das promoções do delivery: criar, editar, ligar/desligar e excluir. */
@Component({
  selector: 'app-promocoes',
  imports: [CabecalhoPaginaComponent, ModalComponent, ToggleComponent, PromocaoFormComponent, MoedaPipe, NgIcon],
  viewProviders: [provideIcons({ lucidePencil, lucidePlus, lucideTrash2 })],
  template: `
    @if (!embutido()) {
      <app-cabecalho-pagina titulo="Promoções" subtitulo="Combos e descontos do delivery">
        <button type="button" class="novo" (click)="abrirNova()"><ng-icon name="lucidePlus" /> Novo</button>
      </app-cabecalho-pagina>
    }

    <section class="area">
      <!-- Um bloco branco só: título em cima e as promoções separadas por uma linha. -->
      <div class="bloco">
      @if (embutido()) {
        <div class="titulo-secao">
          <div>
            <h2 class="titulo">Promoções</h2>
            <p class="subtitulo">Combos e descontos</p>
          </div>
          <button type="button" class="novo" (click)="abrirNova()"><ng-icon name="lucidePlus" /> Novo</button>
        </div>
      }
      @if (carregando()) {
        <p class="vazio-lista">Carregando promoções...</p>
      } @else {
        <ul class="lista">
          @for (promocao of promocoes(); track promocao.id) {
            <li class="linha" [class.pausada]="!promocao.ativa">
              <span class="textos">
                <strong class="nome">{{ promocao.nome }}</strong>
                <span class="itens">{{ resumo(promocao) }}</span>
                @if (!promocao.disponivel) {
                  <span class="alerta">Um dos itens está esgotado ou saiu do cardápio. O cliente não vê esta promoção.</span>
                }
              </span>
              <span class="precos">
                @if (promocao.precoNormal > promocao.preco) {
                  <s>{{ promocao.precoNormal | moeda }}</s>
                }
                <strong>{{ promocao.preco | moeda }}</strong>
              </span>
              <app-toggle
                class="chave"
                [ligado]="promocao.ativa"
                rotuloLigado="Ativa"
                rotuloDesligado="Pausada"
                (alterado)="alternar(promocao)"
              />
              <span class="acoes">
                <button type="button" class="acao" [attr.aria-label]="'Editar ' + promocao.nome" title="Editar" (click)="abrirEdicao(promocao)">
                  <ng-icon name="lucidePencil" aria-hidden="true" />
                </button>
                <button type="button" class="acao excluir" [attr.aria-label]="'Excluir ' + promocao.nome" title="Excluir" (click)="excluindo.set(promocao)">
                  <ng-icon name="lucideTrash2" aria-hidden="true" />
                </button>
              </span>
            </li>
          } @empty {
            <li class="vazio-lista">Nenhuma promoção cadastrada.</li>
          }
        </ul>
      }
      </div>
    </section>

    @if (modalAberto()) {
      <app-modal [titulo]="editando() ? 'Editar promoção' : 'Nova promoção'" [largura]="620" (fechar)="fecharModal()">
        <app-promocao-form
          [promocao]="editando()"
          [produtos]="cardapio.produtos()"
          (salvar)="salvar($event)"
          (cancelar)="fecharModal()"
        />
      </app-modal>
    }

    @if (excluindo(); as promocao) {
      <app-modal titulo="Excluir promoção?" [pergunta]="true" (fechar)="excluindo.set(null)">
        <p class="pergunta">A promoção "{{ promocao.nome }}" sai do app do cliente e não pode ser recuperada.</p>
        <div class="botoes">
          <button type="button" class="botao-secundario" (click)="excluindo.set(null)">Cancelar</button>
          <button type="button" class="botao-confirmar" (click)="excluir(promocao)">Excluir</button>
        </div>
      </app-modal>
    }
  `,
  styles: `
    :host { display: block; }
    .novo {
      display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 20px; border: 0; border-radius: 10px;
      background: var(--vinho, #5c1616); color: #fff; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
    }
    .area { padding: 0 32px 32px; }
    .titulo-secao {
      display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 16px 16px 24px;
      border-bottom: 1px solid #f0e9df;
    }
    /* Mesmo tamanho dos títulos Carrossel e Tela de abertura. */
    .titulo-secao .titulo { margin: 0 0 4px; font-size: 20px; }
    .subtitulo { margin: 0; color: #6b6259; font-size: 14px; }
    /* Lista: uma promoção por linha, dentro de um bloco só. */
    .bloco { overflow: hidden; border: 1px solid #ece4d9; border-radius: 16px; background: #fff; }
    .lista { margin: 0; padding: 0; list-style: none; }
    .linha {
      display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; align-items: center; gap: 24px;
      min-height: 64px; padding: 12px 16px 12px 24px;
    }
    .linha + .linha { border-top: 1px solid #f0e9df; }
    .linha.pausada .nome, .linha.pausada .itens { color: #9a9088; }
    .textos { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .nome { font-size: 15px; font-weight: 600; color: #2a2a2a; }
    .itens { font-size: 13.5px; color: #6b6259; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .alerta { font-size: 13px; color: #8c1d18; }
    .precos { display: inline-flex; align-items: baseline; justify-content: flex-end; gap: 8px; white-space: nowrap; }
    .precos s { color: #8a8178; font-size: 13.5px; }
    .precos strong { color: var(--vinho, #5c1616); font-size: 16px; }
    .chave { --toggle-largura: 40px; --toggle-altura: 22px; }
    .acoes { display: inline-flex; gap: 4px; }
    .acao {
      display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; padding: 0;
      border: 1px solid transparent; border-radius: 10px; background: transparent; color: #8a8178; font-size: 16px; cursor: pointer;
    }
    .acao:hover { border-color: #ece4d9; background: var(--creme, #f6f1ea); color: var(--vinho, #5c1616); }
    .acao.excluir:hover { border-color: #f0cfcd; background: #fbeaea; color: #a1261f; }
    .vazio-lista { padding: 32px 24px; text-align: center; font-size: 14px; color: #8a8178; }
    .vazio { color: #6b6259; }
    .pergunta { margin: 0 0 18px; color: #4a4a4a; }
    .botoes { display: flex; justify-content: flex-end; gap: 10px; }
    @media (max-width: 767px) {
      .area { padding: 0 16px 24px; }
      .titulo-secao { padding: 12px 12px 12px 16px; }
      .linha { grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; padding: 12px 12px 12px 16px; }
      .textos { grid-column: 1 / -1; }
      .itens { white-space: normal; }
      .precos { justify-content: flex-start; }
      .chave { grid-column: 1; }
      .acoes { grid-column: 2; grid-row: 2 / span 2; align-self: center; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromocoesComponent {
  /** Dentro de Configurações do delivery: título da seção no lugar do cabeçalho da página. */
  readonly embutido = input(false);
  protected readonly cardapio = inject(CardapioService);
  private readonly servico = inject(PromocoesService);
  private readonly snackbar = inject(SnackbarService);

  protected readonly promocoes = signal<Promocao[]>([]);
  protected readonly carregando = signal(true);
  protected readonly modalAberto = signal(false);
  protected readonly editando = signal<Promocao | null>(null);
  protected readonly excluindo = signal<Promocao | null>(null);
  protected readonly resumo = resumoDaPromocao;

  constructor() {
    this.servico.listar().subscribe({
      next: (lista) => {
        this.promocoes.set(lista);
        this.carregando.set(false);
      },
      error: () => {
        this.carregando.set(false);
        this.snackbar.mostrar('Não foi possível carregar as promoções.');
      },
    });
  }

  protected abrirNova(): void {
    this.editando.set(null);
    this.modalAberto.set(true);
  }

  protected abrirEdicao(promocao: Promocao): void {
    this.editando.set(promocao);
    this.modalAberto.set(true);
  }

  protected fecharModal(): void {
    this.modalAberto.set(false);
    this.editando.set(null);
  }

  protected salvar(dados: DadosPromocao): void {
    const id = this.editando()?.id ?? null;
    this.servico.salvar(id, dados).subscribe({
      next: (salva) => {
        this.promocoes.update((lista) => (id ? lista.map((item) => (item.id === id ? salva : item)) : [salva, ...lista]));
        this.fecharModal();
        this.snackbar.mostrar(id ? 'Promoção atualizada.' : 'Promoção criada. Ative quando quiser mostrar ao cliente.');
      },
      error: () => this.snackbar.mostrar('Não foi possível salvar a promoção. Tente novamente.'),
    });
  }

  protected alternar(promocao: Promocao): void {
    this.servico.alterarAtiva(promocao.id, !promocao.ativa).subscribe({
      next: (salva) => this.promocoes.update((lista) => lista.map((item) => (item.id === salva.id ? salva : item))),
      error: () => this.snackbar.mostrar('Não foi possível alterar a promoção. Tente novamente.'),
    });
  }

  protected excluir(promocao: Promocao): void {
    this.servico.excluir(promocao.id).subscribe({
      next: () => {
        this.promocoes.update((lista) => lista.filter((item) => item.id !== promocao.id));
        this.excluindo.set(null);
      },
      error: () => this.snackbar.mostrar('Não foi possível excluir a promoção. Tente novamente.'),
    });
  }
}
