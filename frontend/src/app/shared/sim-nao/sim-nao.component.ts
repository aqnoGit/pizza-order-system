import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-sim-nao',
  template: `
    <div role="radiogroup" [attr.aria-label]="rotulo()">
      <button type="button" role="radio" [class.ativo]="resposta() === true" [attr.aria-checked]="resposta() === true" (click)="resposta.set(true)">Sim</button>
      <button type="button" role="radio" [class.ativo]="resposta() === false" [attr.aria-checked]="resposta() === false" (click)="resposta.set(false)">Não</button>
    </div>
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
      border-color: var(--cor-marca, #a13337);
      background: var(--cor-marca, #a13337);
      color: #fff;
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimNaoComponent {
  readonly rotulo = input.required<string>();
  readonly resposta = model<boolean | null>(null);
}
