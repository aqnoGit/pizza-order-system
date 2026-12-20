import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DadosPizzariaService } from '../../../core/pizzaria/dados-pizzaria.service';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';

/** Taxa de entrega do delivery, editada no cabeçalho do cardápio. Salva ao sair do campo ou com Enter. */
@Component({
  selector: 'app-taxa-entrega',
  template: `
    <label class="taxa">
      <span class="rotulo">Taxa de entrega:</span>
      <span class="capsula">
        <span aria-hidden="true">R$</span>
        <input
          inputmode="numeric"
          aria-label="Taxa de entrega"
          [value]="taxaTexto()"
          (input)="digitar($event)"
          (blur)="salvar($event)"
          (keydown.enter)="$any($event.target).blur()"
        />
      </span>
    </label>
  `,
  styles: `
    :host { display: inline-flex; }
    .taxa { display: inline-flex; align-items: center; gap: 8px; }
    .rotulo { font-size: 13px; font-weight: 500; white-space: nowrap; color: #6b6259; }
    .capsula {
      display: inline-flex; align-items: center; gap: 4px; box-sizing: border-box; height: 32px; padding: 0 12px;
      border: 1px solid #e5ddd3; border-radius: 999px; background: #fff; font-size: 14px; font-weight: 600; color: #2a2a2a;
    }
    .capsula:focus-within { border-color: var(--vinho, #5c1616); }
    input { width: 48px; padding: 0; border: none; background: none; font: inherit; color: inherit; text-align: right; }
    input:focus { outline: none; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaxaEntregaComponent {
  private readonly dadosPizzaria = inject(DadosPizzariaService);
  private readonly snackbar = inject(SnackbarService);

  protected readonly taxaTexto = computed(() => this.dadosPizzaria.dados().taxaEntrega.toFixed(2).replace('.', ','));

  constructor() {
    this.dadosPizzaria.carregar();
  }

  /** Máscara de banco: os dígitos entram da direita (5 → 0,05; 750 → 7,50). */
  protected digitar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const centavos = Number(campo.value.replace(/\D/g, '').slice(0, 5) || '0');
    campo.value = (centavos / 100).toFixed(2).replace('.', ',');
  }

  protected salvar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const taxa = Number(campo.value.replace(/\D/g, '') || '0') / 100;
    const atuais = this.dadosPizzaria.dados();
    if (taxa === atuais.taxaEntrega) {
      return;
    }
    this.dadosPizzaria.alterar({ ...atuais, taxaEntrega: taxa }).subscribe({
      next: () => this.snackbar.mostrar('Taxa de entrega atualizada.'),
      error: () => {
        campo.value = this.taxaTexto();
        this.snackbar.mostrar('Não foi possível salvar a taxa de entrega. Tente de novo.');
      },
    });
  }
}
