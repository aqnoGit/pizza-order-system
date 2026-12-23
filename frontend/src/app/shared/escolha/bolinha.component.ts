import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Bolinha que marca a opção escolhida; o miolo cresce ao marcar. O estado acessível fica no botão de quem usa. */
@Component({
  selector: 'app-bolinha',
  host: { 'aria-hidden': 'true', '[class.marcada]': 'marcada()' },
  template: '',
  styles: `
    :host {
      display: grid;
      place-items: center;
      flex: none;
      box-sizing: border-box;
      width: 22px;
      height: 22px;
      border: 2px solid #c9c2ba;
      border-radius: 50%;
      background: #fff;
      transition: border-color 0.2s ease;
    }
    :host::after {
      content: '';
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--cor-marca, #5c1616);
      transform: scale(0);
      transition: transform 0.26s cubic-bezier(0.3, 1.6, 0.5, 1);
    }
    :host(.marcada) {
      border-color: var(--cor-marca, #5c1616);
    }
    :host(.marcada)::after {
      transform: scale(1);
    }
    @media (prefers-reduced-motion: reduce) {
      :host,
      :host::after {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BolinhaComponent {
  readonly marcada = input(false);
}
