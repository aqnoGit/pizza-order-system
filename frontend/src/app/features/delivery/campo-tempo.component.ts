import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMinus, lucidePlus } from '@ng-icons/lucide';

const PASSO_MIN = 5;
const MINIMO_MIN = 5;
const LIMITE_MIN = 300;

/** Tempo médio em minutos, ajustado de 5 em 5 com − e +. */
@Component({
  selector: 'app-campo-tempo',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideMinus, lucidePlus })],
  template: `
    <span class="rotulo" [id]="idRotulo">{{ rotulo() }}</span>
    <div class="contador" role="group" [attr.aria-labelledby]="idRotulo">
      <button type="button" [attr.aria-label]="'Diminuir ' + rotulo().toLowerCase()" [disabled]="minutos() <= minimo" (click)="mudar(-passo)">
        <ng-icon name="lucideMinus" />
      </button>
      <output aria-live="polite">{{ texto(minutos()) }}</output>
      <button type="button" [attr.aria-label]="'Aumentar ' + rotulo().toLowerCase()" [disabled]="minutos() >= limite" (click)="mudar(passo)">
        <ng-icon name="lucidePlus" />
      </button>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .rotulo {
      display: block;
      margin-bottom: 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      white-space: nowrap;
      color: #6b6b6b;
    }
    .contador {
      display: flex;
      align-items: center;
      height: 36px;
      border: 1px solid #d9d0c2;
      border-radius: 8px;
      background: #fff;
      overflow: hidden;
    }
    output {
      flex: 1;
      min-width: 64px;
      text-align: center;
      font-size: 15px;
      font-weight: 600;
      color: #2a2a2a;
      white-space: nowrap;
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 100%;
      border: none;
      background: none;
      font-size: 16px;
      color: var(--cor-marca, #a13337);
      cursor: pointer;
    }
    button:hover:not(:disabled) {
      background: #f5f0e8;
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

  /** 45 → "45 min"; 90 → "1h30"; 60 → "1h". */
  protected texto(minutos: number): string {
    if (minutos < 60) {
      return `${minutos} min`;
    }
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    return resto ? `${horas}h${String(resto).padStart(2, '0')}` : `${horas}h`;
  }
}
