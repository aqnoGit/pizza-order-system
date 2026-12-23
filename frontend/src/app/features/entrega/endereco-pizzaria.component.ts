import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DadosPizzariaService } from '../../core/pizzaria/dados-pizzaria.service';

/**
 * Endereço da pizzaria numa linha só: a letra diminui conforme a largura disponível e o tamanho do
 * endereço (que é editado em Configurações). Só quebra a linha se precisasse ficar menor que 9,5px.
 */
@Component({
  selector: 'app-endereco-pizzaria',
  template: `<span class="linha" [style.--letras]="endereco().length">{{ endereco() }}</span>`,
  styles: `
    :host {
      display: block;
      width: 100%;
      container-type: inline-size;
    }
    .linha {
      display: block;
      /* Cada letra ocupa em média 0,49 do tamanho da fonte. */
      font-size: clamp(9.5px, calc(100cqi / (var(--letras) * 0.49)), 15px);
      line-height: 1.45;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnderecoPizzariaComponent {
  private readonly dados = inject(DadosPizzariaService).dados;
  protected readonly endereco = computed(() => this.dados().endereco);
}
