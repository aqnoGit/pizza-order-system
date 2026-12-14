import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBike, lucideChefHat, lucideConciergeBell, lucidePlus, lucideShieldCheck } from '@ng-icons/lucide';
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

const MENSAGEM_ERRO_SALVAR = 'Não foi possível salvar o integrante. Verifique os dados e tente novamente.';
const MENSAGEM_ERRO_ATIVO = 'Não foi possível alterar o integrante. Tente novamente.';
import { IntegranteFormComponent } from './integrante-form.component';
import { ToggleComponent } from '../../../shared/admin-ui/toggle.component';

@Component({
  selector: 'app-equipe',
  imports: [NgIcon, CabecalhoPaginaComponent, ModalComponent, IntegranteFormComponent, ToggleComponent],
  template: `
    <app-cabecalho-pagina titulo="Equipe" [subtitulo]="resumo()">
      <button type="button" class="novo" (click)="abrirNovo()">
        <ng-icon name="lucidePlus" /> Novo
      </button>
    </app-cabecalho-pagina>

    <section class="area">
      <div class="lista">
        @for (m of integrantes(); track m.id) {
          <div class="linha" [class.inativo]="!m.ativo">
            <span class="icone-funcao" aria-hidden="true"><ng-icon [name]="iconeDe(m.perfil)" /></span>
            <span class="textos">
              <strong>{{ m.nome }}</strong>
              <span class="cargo">{{ m.perfil }}</span>
            </span>
            <app-toggle [ligado]="m.ativo" rotuloLigado="Ativo" rotuloDesligado="Inativo" (alterado)="alternarAtivo(m.id)" />
            <button type="button" class="editar" [attr.aria-label]="'Editar ' + m.nome" (click)="abrirEdicao(m)">Editar</button>
          </div>
        } @empty {
          <p class="vazio">Nenhum integrante cadastrado.</p>
        }
      </div>
    </section>

    @if (modalAberto()) {
      <app-modal [titulo]="integranteEditando() ? 'Editar integrante' : 'Novo integrante'" [largura]="540" (fechar)="fecharModal()">
        <app-integrante-form
          [integrante]="integranteEditando()"
          (salvar)="salvarIntegrante($event)"
          (cancelar)="fecharModal()"
        />
      </app-modal>
    }
  `,
  styles: `
    app-toggle {
      --toggle-largura: 38px;
      --toggle-altura: 22px;
      flex-direction: row;
      gap: 8px;
      justify-self: end;
    }
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    .area {
      display: flex;
      flex-direction: column;
      min-height: 0;
      padding: 0 32px 32px;
    }
    .novo {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 44px;
      padding: 0 20px;
      border: none;
      border-radius: 10px;
      background: var(--vinho, #5c1616);
      color: #fff;
      font: inherit;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
    }
    /* Card com a altura do conteúdo. */
    .lista {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: fit-content;
      max-height: 100%;
      box-sizing: border-box;
      border: 1px solid #e5ddd3;
      border-radius: 14px;
      overflow: auto;
      background: #fff;
    }
    .linha {
      display: grid;
      grid-template-columns: 40px minmax(0, 1fr) auto auto;
      align-items: center;
      gap: 16px;
      padding: 12px 20px;
      border-top: 1px solid var(--areia, #ede5da);
    }
    .linha:first-child {
      border-top: none;
    }
    .linha.inativo {
      opacity: 0.6;
    }
    .icone-funcao {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 38px;
      height: 38px;
      border: 1px solid #e5ddd3;
      border-radius: 10px;
      background: var(--creme, #f6f1ea);
      color: var(--vinho, #5c1616);
      font-size: 18px;
    }
    .textos {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
      min-width: 0;
    }
    .textos strong {
      font-size: 16px;
      font-weight: 600;
      text-transform: capitalize;
    }
    .cargo {
      padding: 2px 9px;
      border: 1px solid #e5ddd3;
      border-radius: 999px;
      background: var(--creme, #f6f1ea);
      color: #5f574c;
      font-size: 12px;
      font-weight: 600;
    }
    .selo {
      justify-self: start;
      padding: 4px 12px;
      border-radius: 999px;
      background: #f4e7e8;
      color: var(--vinho, #5c1616);
      font-size: 14px;
      font-weight: 600;
    }
    .selo.verde {
      background: #e8f4ea;
      color: #2e7d32;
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
    @media (max-width: 767px) {
      .linha {
        grid-template-columns: 38px minmax(0, 1fr) auto auto;
        gap: 12px;
        padding: 14px 16px;
      }
    }
    .vazio {
      margin: 0;
      padding: 24px;
      text-align: center;
      color: #8a8a8a;
    }
  `,
  viewProviders: [provideIcons({ lucideBike, lucideChefHat, lucideConciergeBell, lucidePlus, lucideShieldCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipeComponent {
  private readonly service = inject(EquipeService);
  private readonly snackbar = inject(SnackbarService);

  protected readonly integrantes = this.service.integrantes;
  protected readonly carregando = this.service.carregando;
  protected readonly modalAberto = signal(false);
  protected readonly resumo = computed(() => {
    const todos = this.integrantes();
    const ativos = todos.filter((m) => m.ativo).length;
    return `${todos.length} ${todos.length === 1 ? 'integrante' : 'integrantes'} · ${ativos} ${ativos === 1 ? 'ativo' : 'ativos'}`;
  });
  protected readonly integranteEditando = signal<Integrante | null>(null);

  protected alternarAtivo(id: string): void {
    this.service.alternarAtivo(id).subscribe({
      error: () => this.snackbar.mostrar(MENSAGEM_ERRO_ATIVO),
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
      next: () => this.fecharModal(),
      error: () => this.snackbar.mostrar(MENSAGEM_ERRO_SALVAR),
    });
  }
}
