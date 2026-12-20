import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FuncionamentoService } from '../../../core/funcionamento/funcionamento.service';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { HorarioDia } from '../../../shared/horario/horario-atendimento';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { EquipeComponent } from '../equipe/equipe.component';
import { DadosPizzariaComponent } from './dados-pizzaria.component';
import { HorarioSemanaComponent } from './horario-semana.component';

/** Configurações gerais da pizzaria (só o admin entra na gestão): dados, horário de funcionamento e equipe. */
@Component({
  selector: 'app-configuracoes',
  imports: [CabecalhoPaginaComponent, DadosPizzariaComponent, HorarioSemanaComponent, EquipeComponent],
  template: `
    <app-cabecalho-pagina titulo="Configurações" />
    <div class="area">
      <!-- Um bloco só, com as seções separadas por uma linha. -->
      <div class="cartao">
        <section aria-label="Dados gerais">
          <app-dados-pizzaria />
        </section>
        <section class="secao" aria-label="Dias e horários de funcionamento">
          <app-horario-semana [horarios]="funcionamento.horarios() ?? []" [salvando]="salvando()" (salvar)="salvar($event)" />
        </section>
        <section class="secao" aria-label="Membros e equipe">
          <app-equipe [embutido]="true" />
        </section>
      </div>
      <div class="espaco-final" aria-hidden="true"></div>
    </div>
  `,
  styles: `
    /* Mesma altura das outras telas da gestão: o bloco vai até o fim da tela, mesmo com as seções fechadas. */
    :host { display: flex; flex-direction: column; flex: 1; min-height: 0; width: 100%; box-sizing: border-box; }
    .area { display: flex; flex: 1; flex-direction: column; min-height: 0; padding: 0 32px; }
    .espaco-final { flex: none; height: 32px; }
    .secao { border-top: 1px solid #ece4d9; }
    .cartao {
      flex: 1 0 auto;
      min-width: 0;
      overflow: hidden;
      border: 1px solid #ece4d9;
      border-radius: 16px;
      background: #fff;
      box-shadow: 0 1px 2px rgba(74, 42, 38, 0.04), 0 4px 16px rgba(74, 42, 38, 0.04);
    }
    @media (max-width: 767px) {
      .area { padding: 0 16px; }
      .espaco-final { height: 24px; }
      .cartao { border-radius: 14px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracoesComponent {
  protected readonly funcionamento = inject(FuncionamentoService);
  private readonly snackbar = inject(SnackbarService);

  constructor() {
    this.funcionamento.carregar();
  }

  protected readonly salvando = signal(false);

  protected salvar(horarios: HorarioDia[]): void {
    this.salvando.set(true);
    this.funcionamento.definirHorarios(horarios).subscribe({
      next: () => {
        this.salvando.set(false);
        this.snackbar.mostrar('Horário de funcionamento salvo.');
      },
      error: () => {
        this.salvando.set(false);
        this.snackbar.mostrar('Não foi possível salvar o horário. Tente de novo.');
      },
    });
  }
}
