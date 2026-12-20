import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';

/** Campo de busca com a lupa dentro (sabores do garçom e itens de promoção). */
@Component({
  selector: 'app-campo-busca',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideSearch })],
  template: `
    <ng-icon name="lucideSearch" aria-hidden="true" />
    <input type="search" [placeholder]="placeholder()" [attr.aria-label]="rotulo()" [value]="valor()" (input)="valor.set(texto($event))" />
  `,
  styles: `
    :host { position: relative; display: flex; }
    ng-icon {
      position: absolute; top: 50%; left: 12px; transform: translateY(-50%); font-size: 17px; color: #8a8178;
      pointer-events: none;
    }
    input {
      width: 100%; height: 44px; padding: 0 12px 0 38px; box-sizing: border-box; border: 1px solid #d9d0c2;
      border-radius: 10px; background: #fff; font: inherit; font-size: 15px;
    }
    input:focus { outline: none; border-color: var(--cor-marca, #5c1616); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoBuscaComponent {
  readonly valor = model('');
  readonly placeholder = input('Buscar...');
  readonly rotulo = input('Buscar');

  protected texto(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}
