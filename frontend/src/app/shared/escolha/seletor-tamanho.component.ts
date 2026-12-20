import { ChangeDetectionStrategy, Component, model } from '@angular/core';

export type TamanhoPizzaEscolha = 'MEDIA' | 'GRANDE';

/** Média ou Grande, lado a lado (cardápio do garçom e itens de promoção). */
@Component({
  selector: 'app-seletor-tamanho',
  template: `
    <div class="tamanhos" role="radiogroup" aria-label="Tamanho da pizza">
      @for (opcao of opcoes; track opcao.valor) {
        <button
          type="button"
          role="radio"
          class="tamanho"
          [class.ativo]="tamanho() === opcao.valor"
          [attr.aria-checked]="tamanho() === opcao.valor"
          (click)="tamanho.set(opcao.valor)"
        >{{ opcao.rotulo }}</button>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .tamanhos { display: flex; gap: 8px; }
    .tamanho {
      flex: 1; height: 44px; border: 1px solid #d9d0c2; border-radius: 10px; background: #fff;
      font: inherit; font-size: 15px; color: #2a2a2a; cursor: pointer;
    }
    .tamanho.ativo { border-color: var(--cor-marca, #5c1616); background: var(--cor-marca, #5c1616); color: #fff; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeletorTamanhoComponent {
  readonly tamanho = model<TamanhoPizzaEscolha>('MEDIA');
  protected readonly opcoes: { valor: TamanhoPizzaEscolha; rotulo: string }[] = [
    { valor: 'MEDIA', rotulo: 'Média' },
    { valor: 'GRANDE', rotulo: 'Grande' },
  ];
}
