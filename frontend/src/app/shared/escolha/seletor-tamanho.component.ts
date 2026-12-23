import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { ChaveDeslizanteComponent } from './chave-deslizante.component';

export type TamanhoPizzaEscolha = 'MEDIA' | 'GRANDE';

/** Média ou Grande, lado a lado (cardápio do garçom e itens de promoção). */
@Component({
  selector: 'app-seletor-tamanho',
  imports: [ChaveDeslizanteComponent],
  template: `
    <app-chave-deslizante
      rotulo="Tamanho da pizza"
      [opcoes]="rotulos"
      [escolhida]="tamanho() === 'MEDIA' ? 0 : 1"
      (escolher)="tamanho.set($event === 0 ? 'MEDIA' : 'GRANDE')"
    />
  `,
  styles: `
    :host { display: block; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeletorTamanhoComponent {
  readonly tamanho = model<TamanhoPizzaEscolha>('MEDIA');
  protected readonly rotulos = ['Média', 'Grande'] as const;
}
