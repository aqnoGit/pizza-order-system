import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBike, lucideMinus, lucidePlus, lucideStore } from '@ng-icons/lucide';

const PASSO_MIN = 5;
const MINIMO_MIN = 5;
const LIMITE_MIN = 300;

/** Tempo médio em minutos, ajustado de 5 em 5 com − e +. */
@Component({
  selector: 'app-campo-tempo',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideBike, lucideMinus, lucidePlus, lucideStore })],
  template: `
    <span class="rotulo" [id]="idRotulo">
      @if (icone()) {
        <ng-icon [name]="icone()" aria-hidden="true" />
      }
      {{ rotulo() }}:
    </span>
    <div class="contador" role="group" [attr.aria-labelledby]="idRotulo">
      <button type="button" [attr.aria-label]="'Diminuir tempo de ' + rotulo().toLowerCase()" [disabled]="minutos() <= minimo" (click)="mudar(-passo)">
        <ng-icon name="lucideMinus" />
      </button>
      <output aria-live="polite">
        <span class="valor">{{ partes(minutos()).valor }}</span>
        @if (partes(minutos()).unidade; as unidade) {
          <span class="unidade">{{ unidade }}</span>
        }
      </output>
      <button type="button" [attr.aria-label]="'Aumentar tempo de ' + rotulo().toLowerCase()" [disabled]="minutos() >= limite" (click)="mudar(passo)">
        <ng-icon name="lucidePlus" />
      </button>
    </div>
  `,
  styles: `
    /* Em linha: ícone + rótulo ao lado de um grupo único [ − | 55 min | + ]. */
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .rotulo {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      color: #4a2a26;
    }
    .rotulo ng-icon {
      font-size: 15px;
      color: var(--vinho, #5c1616);
    }
    .contador {
      display: inline-flex;
      align-items: stretch;
      height: 34px;
      overflow: hidden;
      border: 1px solid #dfd5c9;
      border-radius: 8px;
      background: #fff;
    }
    output {
      display: inline-flex;
      align-items: baseline;
      justify-content: center;
      align-self: center;
      gap: 3px;
      min-width: 68px;
      padding: 0 10px;
      white-space: nowrap;
    }
    .valor {
      font-size: 15px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: #2a2320;
    }
    .unidade {
      font-size: 12px;
      color: #8a8178;
    }
    button {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 32px;
      padding: 0;
      border: none;
      background: var(--creme, #f6f1ea);
      font-size: 14px;
      color: var(--vinho, #5c1616);
      cursor: pointer;
      transition: background-color 0.15s ease;
    }
    button:first-child {
      border-right: 1px solid #dfd5c9;
    }
    button:last-child {
      border-left: 1px solid #dfd5c9;
    }
    button:hover:not(:disabled) {
      background: #f3e4e2;
    }
    button:disabled {
      color: #cfc6b8;
      cursor: default;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoTempoComponent {
  private static proximoId = 0;

  readonly rotulo = input.required<string>();
  /** Ícone discreto ao lado do rótulo (ex.: lucideBike, lucideStore). */
  readonly icone = input<string>('');
  readonly minutos = input.required<number>();
  readonly alterado = output<number>();

  protected readonly idRotulo = `campo-tempo-${CampoTempoComponent.proximoId++}`;
  protected readonly passo = PASSO_MIN;
  protected readonly minimo = MINIMO_MIN;
  protected readonly limite = LIMITE_MIN;

  protected mudar(delta: number): void {
    const novo = Math.min(LIMITE_MIN, Math.max(MINIMO_MIN, this.minutos() + delta));
    if (novo !== this.minutos()) {
      this.alterado.emit(novo);
    }
  }

  /** 45 → "45" + "min"; 90 → "1h30"; 60 → "1h". */
  protected partes(minutos: number): { valor: string; unidade: string } {
    if (minutos < 60) {
      return { valor: String(minutos), unidade: 'min' };
    }
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    return { valor: resto ? `${horas}h${String(resto).padStart(2, '0')}` : `${horas}h`, unidade: '' };
  }
}
