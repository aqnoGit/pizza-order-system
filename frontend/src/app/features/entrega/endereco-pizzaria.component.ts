import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DadosPizzariaService } from '../../core/pizzaria/dados-pizzaria.service';

/**
 * Endereço da pizzaria. Normal: uma linha só, com a letra diminuindo conforme a largura disponível e o
 * tamanho do endereço (editado em Configurações); só quebra se precisasse ficar menor que 9,5px.
 * "duasLinhas": rua e bairro em cima, cidade embaixo, para ficar ao lado de um ícone como os outros textos.
 */
@Component({
  selector: 'app-endereco-pizzaria',
  host: { '[class.duas-linhas]': 'duasLinhas()', '[style.--letras]': 'letras()' },
  template: `
    @if (duasLinhas()) {
      <span>{{ rua() }}</span>
      <span>{{ cidade() }}</span>
    } @else {
      <span class="linha">{{ dados().endereco }}</span>
    }
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      container-type: inline-size;
    }
    :host(.duas-linhas) {
      display: grid;
      gap: 2px;
    }
    :host(.duas-linhas) span {
      font-size: clamp(11px, calc(100cqi / (var(--letras) * 0.49)), 14px);
      line-height: 1.4;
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
  protected readonly dados = inject(DadosPizzariaService).dados;
  readonly duasLinhas = input(false);
  protected readonly rua = computed(() => `${this.dados().rua}, ${this.dados().numero} - ${this.dados().bairro}`);
  protected readonly cidade = computed(() => `${this.dados().cidade} - ${this.dados().estado}`);
  /** Tamanho da linha mais comprida: é ela que decide a letra. */
  protected readonly letras = computed(() =>
    this.duasLinhas() ? Math.max(this.rua().length, this.cidade().length) : this.dados().endereco.length,
  );
}
