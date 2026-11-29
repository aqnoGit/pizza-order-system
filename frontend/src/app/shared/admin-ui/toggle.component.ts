import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-toggle',
  template: `
    <button
      type="button"
      class="toggle"
      role="switch"
      [attr.aria-checked]="ligado()"
      [class.ligado]="ligado()"
      (click)="alterado.emit(!ligado())"
    >
      <span class="bolinha"></span>
    </button>
    @if (comRotulo()) {
      <span class="rotulo" [class.ligado]="ligado()">{{ ligado() ? rotuloLigado() : rotuloDesligado() }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .toggle {
      position: relative;
      width: 54px;
      height: 30px;
      padding: 0;
      border: none;
      border-radius: 999px;
      background: #bdbdbd;
      cursor: pointer;
    }
    .toggle.ligado {
      background: #7a1b22;
    }
    .bolinha {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #fff;
      transition: transform 0.15s ease;
    }
    .toggle.ligado .bolinha {
      transform: translateX(24px);
    }
    .rotulo {
      font-size: 13px;
      color: #8a8a8a;
    }
    .rotulo.ligado {
      color: #7a1b22;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToggleComponent {
  readonly ligado = input<boolean>(false);
  readonly rotuloLigado = input<string>('Disponível');
  readonly rotuloDesligado = input<string>('Esgotado');
  readonly comRotulo = input<boolean>(true);
  readonly alterado = output<boolean>();
}
