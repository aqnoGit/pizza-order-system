import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideX } from '@ng-icons/lucide';
import { ChaveDeslizanteComponent } from '../escolha/chave-deslizante.component';

@Component({
  selector: 'app-sim-nao',
  imports: [ChaveDeslizanteComponent, NgIcon],
  viewProviders: [provideIcons({ lucideCheck, lucideX })],
  template: `
    @if (!icones() && !secundario()) {
      <app-chave-deslizante
        [rotulo]="rotulo()"
        [opcoes]="opcoes"
        [escolhida]="resposta() === null ? null : resposta() ? 0 : 1"
        (escolher)="resposta.set($event === 0)"
      />
    } @else {
    <div role="radiogroup" [attr.aria-label]="rotulo()" [class.tatil]="icones()" [class.secundario]="secundario()">
      <button type="button" role="radio" [class.ativo]="resposta() === true" [attr.aria-checked]="resposta() === true" (click)="resposta.set(true)">
        @if (icones()) {
          <span class="marca" aria-hidden="true"><ng-icon name="lucideCheck" /></span>
        }
        @if (secundario() && resposta() === true) {
          <ng-icon name="lucideCheck" aria-hidden="true" />
        }
        Sim
      </button>
      <button type="button" role="radio" [class.ativo]="resposta() === false" [attr.aria-checked]="resposta() === false" (click)="resposta.set(false)">
        @if (icones()) {
          <span class="marca" aria-hidden="true"><ng-icon name="lucideX" /></span>
        }
        @if (secundario() && resposta() === false) {
          <ng-icon name="lucideCheck" aria-hidden="true" />
        }
        Não
      </button>
    </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    div {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    button {
      height: 44px;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
      color: #2a2a2a;
      cursor: pointer;
    }
    button.ativo {
      border-color: var(--cor-marca, #5c1616);
      background: var(--cor-marca, #5c1616);
      color: #fff;
      font-weight: 600;
    }
    /* Versão secundária (sub-pergunta): escolhido em branco, borda vinho, negrito e check. */
    .secundario button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border-color: #e5ddd3;
    }
    .secundario button.ativo {
      border: 1.5px solid var(--cor-marca, #5c1616);
      background: #fff;
      color: var(--cor-marca, #5c1616);
      font-weight: 700;
    }
    .secundario ng-icon {
      font-size: 16px;
    }
    /* Versão tátil (admin): ícone em círculo e destaque claro, sem fundo sólido. */
    .tatil button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      height: 52px;
      border-color: #e5ddd3;
      font-weight: 600;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }
    .tatil button:hover:not(.ativo) {
      border-color: #cdbfae;
      background: var(--creme, #f6f1ea);
    }
    .tatil .marca {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border: 1px solid #ddd3c6;
      border-radius: 50%;
      background: #fff;
      color: #a39889;
      font-size: 14px;
    }
    .tatil button.ativo {
      border: 1.5px solid var(--vinho, #5c1616);
      background: #faf1f0;
      color: var(--vinho, #5c1616);
    }
    .tatil button.ativo .marca {
      border-color: var(--vinho, #5c1616);
      background: var(--vinho, #5c1616);
      color: #fff;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimNaoComponent {
  protected readonly opcoes = ['Sim', 'Não'] as const;
  readonly rotulo = input.required<string>();
  /** Botões táteis com ícone (✓ / ✕) e destaque claro quando escolhidos. */
  readonly icones = input(false);
  /** Para sub-perguntas: o escolhido fica branco com borda vinho e check, em vez de vinho sólido. */
  readonly secundario = input(false);
  readonly resposta = model<boolean | null>(null);
}
