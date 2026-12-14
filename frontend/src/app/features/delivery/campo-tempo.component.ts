import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBike, lucideStore } from '@ng-icons/lucide';
import { ContadorQuantidadeComponent } from '../../shared/contador-quantidade/contador-quantidade.component';

const PASSO_MIN = 5;
const MINIMO_MIN = 5;
const LIMITE_MIN = 300;

/** Tempo médio em minutos, ajustado de 5 em 5 com − e +. */
@Component({
  selector: 'app-campo-tempo',
  imports: [NgIcon, ContadorQuantidadeComponent],
  viewProviders: [provideIcons({ lucideBike, lucideStore })],
  template: `
    <span class="rotulo" [id]="idRotulo">
      @if (icone()) {
        <ng-icon [name]="icone()" aria-hidden="true" />
      }
      {{ rotulo() }}:
    </span>
    <app-contador-quantidade
      [capsula]="true"
      [attr.aria-labelledby]="idRotulo"
      [rotuloMenos]="'Diminuir tempo de ' + rotulo().toLowerCase()"
      [rotuloMais]="'Aumentar tempo de ' + rotulo().toLowerCase()"
      [minimo]="minimo"
      [maximo]="limite"
      [passo]="passo"
      [quantidade]="minutos()"
      (quantidadeChange)="alterado.emit($event)"
    >
      <span class="valor">{{ partes(minutos()).valor }}</span>
      @if (partes(minutos()).unidade; as unidade) {
        <span class="unidade">{{ unidade }}</span>
      }
    </app-contador-quantidade>
  `,
  styles: `
    /* Ícone + rótulo ao lado de uma cápsula leve [ − 55 min + ], no mesmo estilo da quantidade do carrinho. */
    :host {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .rotulo {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      color: #6b6259;
    }
    .rotulo ng-icon {
      font-size: 15px;
      color: var(--vinho, #5c1616);
    }
    app-contador-quantidade {
      min-width: 0;
    }
    .valor {
      display: inline-block;
      min-width: 22px;
      text-align: right;
    }
    .unidade {
      font-size: 12px;
      font-weight: 400;
      color: #8a8178;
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
