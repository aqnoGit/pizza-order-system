import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBike, lucideChefHat, lucideConciergeBell, lucideChevronDown, lucidePencil, lucidePlus, lucideShieldCheck, lucideTrash2 } from '@ng-icons/lucide';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { DadosIntegrante, EquipeService, Integrante, PerfilIntegrante } from './equipe.service';

/** Ícone discreto de cada função, no lugar do círculo com iniciais. */
const ICONE_DO_PERFIL: Record<PerfilIntegrante, string> = {
  Administrador: 'lucideShieldCheck',
  Garçom: 'lucideConciergeBell',
  Cozinha: 'lucideChefHat',
  Delivery: 'lucideBike',
};

const MENSAGEM_ERRO_SALVAR = 'Não foi possível salvar o membro. Verifique os dados e tente novamente.';
import { IntegranteFormComponent } from './integrante-form.component';

@Component({
  selector: 'app-equipe',
  host: { '[class.embutido]': 'embutido()' },
  imports: [NgIcon, CabecalhoPaginaComponent, ModalComponent, IntegranteFormComponent],
  template: `
    @if (embutido()) {
      <!-- Dentro de Configurações: cabeçalho do card em vez do cabeçalho da página. -->
      <header class="cabecalho" [class.aberta]="aberta()">
        <button type="button" class="alternar" [attr.aria-expanded]="aberta()" aria-controls="conteudo-equipe" (click)="aberta.set(!aberta())">
          <span class="textos-cabecalho">
            <h2>Membros e equipe</h2>
          </span>
          <ng-icon class="seta" name="lucideChevronDown" aria-hidden="true" />
        </button>
      </header>
    } @else {
      <app-cabecalho-pagina titulo="Equipe" [subtitulo]="resumo()">
        <button type="button" class="botao-principal alto" (click)="abrirNovo()">
          <ng-icon name="lucidePlus" aria-hidden="true" /> Novo
        </button>
      </app-cabecalho-pagina>
    }

    @if (aberta()) {
    <section class="area" id="conteudo-equipe">
      <ul class="lista">
        @for (m of integrantes(); track m.id) {
          <li class="linha" [class.inativo]="!m.ativo">
            <span class="icone-funcao" [title]="m.perfil" role="img" [attr.aria-label]="m.perfil"><ng-icon [name]="iconeDe(m.perfil)" /></span>
            <span class="textos">
              <strong class="nome">{{ m.usuario }}</strong>
              @if (!m.ativo) {
                <span class="inativo-selo">Inativo</span>
              }
            </span>
            <span class="acoes">
              <button type="button" class="editar" [attr.aria-label]="'Editar ' + m.usuario" title="Editar" (click)="abrirEdicao(m)">
                <ng-icon name="lucidePencil" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="editar excluir"
                [attr.aria-label]="'Excluir ' + m.usuario"
                [title]="m.perfil === 'Administrador' ? 'O administrador não pode ser excluído' : 'Excluir'"
                [disabled]="m.perfil === 'Administrador'"
                (click)="excluindo.set(m)"
              >
                <ng-icon name="lucideTrash2" aria-hidden="true" />
              </button>
            </span>
          </li>
        } @empty {
          <li class="vazio">Nenhum membro cadastrado.</li>
        }
      </ul>
      @if (embutido()) {
        <!-- Rodapé igual ao do horário: botão principal encostado à direita. -->
        <footer class="rodape">
          <button type="button" class="botao-principal" (click)="abrirNovo()">
            <ng-icon name="lucidePlus" aria-hidden="true" /> Novo
          </button>
        </footer>
      }
    </section>
    }

    @if (excluindo(); as membro) {
      <app-modal titulo="Excluir membro?" [pergunta]="true" (fechar)="excluindo.set(null)">
        <p class="pergunta">{{ membro.usuario }} sai da equipe e não consegue mais entrar no sistema.</p>
        <div class="botoes">
          <button type="button" class="botao-secundario" (click)="excluindo.set(null)">Cancelar</button>
          <button type="button" class="botao-confirmar" [disabled]="excluindoAgora()" (click)="excluir(membro)">Excluir</button>
        </div>
      </app-modal>
    }

    @if (modalAberto()) {
      <app-modal [titulo]="integranteEditando() ? 'Editar membro' : 'Novo membro'" [largura]="540" (fechar)="fecharModal()">
        <app-integrante-form
          [integrante]="integranteEditando()"
          (salvar)="salvarIntegrante($event)"
          (cancelar)="fecharModal()"
        />
      </app-modal>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; flex: 1; min-height: 0; }
    :host(.embutido) { display: block; }

    .cabecalho {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 20px 24px;
    }
    .cabecalho.aberta { border-bottom: 1px solid #f0e9df; }
    .alternar {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 16px;
      width: 100%;
      min-width: 0;
      margin: 0;
      padding: 0;
      border: none;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .alternar:focus-visible { outline: none; border-radius: 8px; box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.2); }
    .alternar .textos-cabecalho { flex: 1; min-width: 0; }
    .seta {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      color: #8a8178;
      font-size: 18px;
      transition: transform 0.2s ease, background-color 0.15s ease, color 0.15s ease;
    }
    .alternar:hover .seta { background: var(--creme, #f6f1ea); color: var(--vinho, #5c1616); }
    .aberta .seta { transform: rotate(180deg); }
    .rodape { display: flex; justify-content: flex-end; padding: 16px 24px; border-top: 1px solid #f0e9df; }
    h2 { margin: 0; font-size: 18px; font-weight: 600; line-height: 1.3; color: #2a2a2a; }
    .meta { margin: 4px 0 0; font-size: 13px; color: #8a8178; }

    .botao-principal {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      flex: none;
      min-width: 96px;
      height: 40px;
      padding: 0 16px;
      border: none;
      border-radius: 10px;
      background: var(--vinho, #5c1616);
      color: #fff;
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition: background-color 0.15s ease;
    }
    .botao-principal.alto { height: 44px; padding: 0 20px; font-size: 15px; }
    .botao-principal:hover { background: #4a1111; }
    .botao-principal:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.25); }
    .botao-principal ng-icon { font-size: 16px; }

    /* Página solta (fora de Configurações): a lista vira o próprio card. */
    .area { display: flex; flex-direction: column; min-height: 0; padding: 0 32px 32px; }
    :host(.embutido) .area { padding: 0; }
    .lista { margin: 0; padding: 0; list-style: none; }
    :host(:not(.embutido)) .lista {
      overflow: auto;
      border: 1px solid #ece4d9;
      border-radius: 16px;
      background: #fff;
    }

    .linha {
      display: grid;
      grid-template-columns: 40px minmax(0, 1fr) auto;
      align-items: center;
      gap: 16px;
      min-height: 64px;
      padding: 8px 24px;
      border-top: 1px solid #f0e9df;
      transition: background-color 0.15s ease;
    }
    .linha:first-child { border-top: none; }
    .linha:hover { background: #fcfaf7; }

    .icone-funcao {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: var(--creme, #f6f1ea);
      color: var(--vinho, #5c1616);
      font-size: 18px;
      transition: background-color 0.2s ease, color 0.2s ease;
    }
    .textos { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .nome {
      overflow: hidden;
      font-size: 15px;
      font-weight: 600;
      color: #2a2a2a;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .inativo-selo {
      padding: 1px 8px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
    }
    .inativo-selo { border: 1px solid #e5ddd3; color: #8a8178; }

    /* Inativo: ícone cinza e nome apagado. */
    .linha.inativo .icone-funcao { background: #f1eeea; color: #a89f95; }
    .linha.inativo .nome { color: #9a9088; }

    .acoes { display: inline-flex; gap: 4px; }
    .excluir:hover:not(:disabled) { border-color: #f0cfcd; background: #fbeaea; color: #a1261f; }
    .excluir:disabled { color: #cfc6bc; cursor: not-allowed; }
    .pergunta { margin: 0 0 18px; color: #4a4a4a; }
    .botoes { display: flex; justify-content: flex-end; gap: 10px; }

    .editar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 10px;
      background: transparent;
      color: #6b6259;
      font-size: 16px;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }
    .editar:hover:not(:disabled) { border-color: #ece4d9; background: var(--creme, #f6f1ea); color: var(--vinho, #5c1616); }
    .editar:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.2); }

    .vazio { padding: 32px 24px; text-align: center; font-size: 14px; color: #8a8178; }

    @media (max-width: 767px) {
      .area { padding: 0 16px 24px; }
    }
    @media (max-width: 560px) {
      .cabecalho { padding: 16px; }
      .linha { gap: 12px; padding: 10px 16px; }
      .editar { width: 40px; height: 40px; }
      .linha { grid-template-columns: 40px minmax(0, 1fr) auto; }
    }
    @media (max-width: 560px) {
      .rodape { padding: 16px; }
      .rodape .botao-principal { width: 100%; height: 44px; }
    }
  `,
  viewProviders: [provideIcons({ lucideBike, lucideChefHat, lucideConciergeBell, lucideChevronDown, lucidePencil, lucidePlus, lucideShieldCheck, lucideTrash2 })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipeComponent {
  /** true quando aparece dentro de Configurações. */
  readonly embutido = input(false);
  /** Em Configurações começa recolhida; na página solta fica sempre aberta. */
  protected readonly aberta = linkedSignal(() => !this.embutido());
  private readonly service = inject(EquipeService);
  private readonly snackbar = inject(SnackbarService);

  protected readonly integrantes = this.service.integrantes;
  protected readonly carregando = this.service.carregando;
  protected readonly modalAberto = signal(false);
  protected readonly resumo = computed(() => {
    const todos = this.integrantes();
    const ativos = todos.filter((m) => m.ativo).length;
    return `${todos.length} ${todos.length === 1 ? 'membro' : 'membros'} · ${ativos} ${ativos === 1 ? 'ativo' : 'ativos'}`;
  });
  protected readonly integranteEditando = signal<Integrante | null>(null);
  protected readonly excluindo = signal<Integrante | null>(null);
  protected readonly excluindoAgora = signal(false);

  protected excluir(membro: Integrante): void {
    this.excluindoAgora.set(true);
    this.service.excluir(membro.id).subscribe({
      next: () => {
        this.excluindoAgora.set(false);
        this.excluindo.set(null);
        this.snackbar.mostrar('Membro excluído.');
      },
      error: (erro: { status?: number; error?: { mensagem?: string } }) => {
        this.excluindoAgora.set(false);
        this.snackbar.mostrar(erro.status === 409 && erro.error?.mensagem ? erro.error.mensagem : 'Não foi possível excluir o membro. Tente novamente.');
      },
    });
  }

  protected iconeDe(perfil: PerfilIntegrante): string {
    return ICONE_DO_PERFIL[perfil] ?? 'lucideShieldCheck';
  }

  protected abrirNovo(): void {
    this.integranteEditando.set(null);
    this.modalAberto.set(true);
  }

  protected abrirEdicao(integrante: Integrante): void {
    this.integranteEditando.set(integrante);
    this.modalAberto.set(true);
  }

  protected fecharModal(): void {
    this.modalAberto.set(false);
  }

  protected salvarIntegrante(dados: DadosIntegrante): void {
    this.service.salvar(this.integranteEditando()?.id ?? null, dados).subscribe({
      next: () => {
        this.snackbar.mostrar(this.integranteEditando() ? 'Membro atualizado.' : 'Membro adicionado.');
        this.fecharModal();
      },
      error: () => this.snackbar.mostrar(MENSAGEM_ERRO_SALVAR),
    });
  }
}
