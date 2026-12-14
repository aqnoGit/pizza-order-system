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
    /* Tamanho ajustável por variável: --toggle-largura / --toggle-altura (padrão 54x30). */
    .toggle {
      --bolinha: calc(var(--toggle-altura, 30px) - 8px);
      position: relative;
      flex: none;
      width: var(--toggle-largura, 54px);
      height: var(--toggle-altura, 30px);
      padding: 0;
      border: none;
      border-radius: 999px;
      background: #bdbdbd;
      cursor: pointer;
    }
    .toggle.ligado {
      background: var(--vinho, #5c1616);
    }
    .bolinha {
      position: absolute;
      top: 4px;
      left: 4px;
      width: var(--bolinha);
      height: var(--bolinha);
      border-radius: 50%;
      background: #fff;
      transition: transform 0.15s ease;
    }
    .toggle.ligado .bolinha {
      transform: translateX(calc(var(--toggle-largura, 54px) - var(--bolinha) - 8px));
    }
    .rotulo {
      font-size: 13px;
      color: #8a8a8a;
    }
    .rotulo.ligado {
      color: var(--vinho, #5c1616);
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
