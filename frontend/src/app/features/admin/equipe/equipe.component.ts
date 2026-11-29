import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePencil, lucidePlus } from '@ng-icons/lucide';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { DadosIntegrante, EquipeService, Integrante } from './equipe.service';

const MENSAGEM_ERRO_SALVAR = 'Não foi possível salvar o integrante. Verifique os dados e tente novamente.';
const MENSAGEM_ERRO_ATIVO = 'Não foi possível alterar o integrante. Tente novamente.';
import { IntegranteFormComponent } from './integrante-form.component';
import { ToggleComponent } from '../../../shared/admin-ui/toggle.component';

@Component({
  selector: 'app-equipe',
  imports: [NgIcon, CabecalhoPaginaComponent, ModalComponent, IntegranteFormComponent, ToggleComponent],
  template: `
    <app-cabecalho-pagina titulo="Equipe">
      <button type="button" class="novo" (click)="abrirNovo()">
        <ng-icon name="lucidePlus" /> Novo
      </button>
    </app-cabecalho-pagina>

    <section class="area">
      <div class="lista">
        @for (m of integrantes(); track m.id) {
          <div class="linha" [class.inativo]="!m.ativo">
            <span class="avatar">{{ iniciais(m.nome) }}</span>
            <span class="textos">
              <strong>{{ m.nome }}</strong>
              <small>{{ m.perfil }}</small>
            </span>
            <app-toggle [ligado]="m.ativo" rotuloLigado="Ativo" rotuloDesligado="Inativo" (alterado)="alternarAtivo(m.id)" />
            <button type="button" class="editar" aria-label="Editar integrante" (click)="abrirEdicao(m)">
              <ng-icon name="lucidePencil" />
            </button>
          </div>
        } @empty {
          <p class="vazio">Nenhum integrante cadastrado.</p>
        }
      </div>
    </section>

    @if (modalAberto()) {
      <app-modal [titulo]="integranteEditando() ? 'Editar integrante' : 'Novo integrante'" (fechar)="fecharModal()">
        <app-integrante-form
          [integrante]="integranteEditando()"
          (salvar)="salvarIntegrante($event)"
          (cancelar)="fecharModal()"
        />
      </app-modal>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    .area {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
      padding: 0 32px 32px;
    }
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
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
    }
    .lista {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
      border-radius: 12px;
      overflow: auto;
      background: #fff;
    }
    .linha {
      display: grid;
      grid-template-columns: 56px 1fr 120px 46px;
      align-items: center;
      gap: 16px;
      padding: 18px 26px;
      border-top: 1px solid #efe9df;
    }
    .linha:first-child {
      border-top: none;
    }
    .linha.inativo {
      opacity: 0.6;
    }
    .avatar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: #f5ebdc;
      color: #7a1b22;
      font-weight: 700;
    }
    .textos {
      display: flex;
      flex-direction: column;
    }
    .textos strong {
      font-size: 19px;
    }
    .textos small {
      font-size: 14px;
      color: #8a8a8a;
    }
    .selo {
      justify-self: start;
      padding: 4px 12px;
      border-radius: 999px;
      background: #f4e7e8;
      color: #7a1b22;
      font-size: 14px;
      font-weight: 600;
    }
    .selo.verde {
      background: #e8f4ea;
      color: #2e7d32;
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
      background: #f5ebdc;
    }
    @media (max-width: 767px) {
      .linha {
        grid-template-columns: 52px minmax(0, 1fr) auto 40px;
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
  viewProviders: [provideIcons({ lucidePencil, lucidePlus })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipeComponent {
  private readonly service = inject(EquipeService);
  private readonly snackbar = inject(SnackbarService);

  protected readonly integrantes = this.service.integrantes;
  protected readonly carregando = this.service.carregando;
  protected readonly modalAberto = signal(false);
  protected readonly integranteEditando = signal<Integrante | null>(null);

  protected alternarAtivo(id: string): void {
    this.service.alternarAtivo(id).subscribe({
      error: () => this.snackbar.mostrar(MENSAGEM_ERRO_ATIVO),
    });
  }

  protected iniciais(nome: string): string {
    return nome
      .split(' ')
      .slice(0, 2)
      .map((parte) => parte.charAt(0).toUpperCase())
      .join('');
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
