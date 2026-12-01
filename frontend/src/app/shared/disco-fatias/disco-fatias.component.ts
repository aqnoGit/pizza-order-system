import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-disco-fatias',
  template: `
    <svg viewBox="0 0 24 24" [attr.width]="tamanho()" [attr.height]="tamanho()" aria-hidden="true">
      <circle class="massa" cx="12" cy="12" r="10.6" />
      <circle class="recheio" cx="12" cy="12" r="8.6" />
      @for (fatia of fatiasDesenhadas(); track $index) {
        <line x1="12" y1="12" [attr.x2]="fatia.x" [attr.y2]="fatia.y" />
        <circle class="cobertura" [attr.cx]="fatia.cx" [attr.cy]="fatia.cy" r="0.95" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    svg {
      overflow: visible;
      stroke: currentColor;
      stroke-linecap: round;
    }
    .massa {
      fill: none;
      stroke-width: 1.8;
    }
    .recheio {
      fill: currentColor;
      fill-opacity: 0.14;
      stroke: none;
    }
    line {
      stroke-width: 1.1;
    }
    .cobertura {
      fill: currentColor;
      stroke: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiscoFatiasComponent {
  readonly fatias = input.required<number>();
  readonly tamanho = input(24);

  protected readonly fatiasDesenhadas = computed(() => {
    const passo = (2 * Math.PI) / this.fatias();
    return Array.from({ length: this.fatias() }, (_, indice) => {
      const angulo = indice * passo - Math.PI / 2;
      const meio = angulo + passo / 2;
      return {
        x: 12 + 8.6 * Math.cos(angulo),
        y: 12 + 8.6 * Math.sin(angulo),
        cx: 12 + 5.4 * Math.cos(meio),
        cy: 12 + 5.4 * Math.sin(meio),
      };
    });
  });
}
