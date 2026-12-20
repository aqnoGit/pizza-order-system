import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-toggle',
  template: `
    <button
      type="button"
      class="toggle"
      role="switch"
      [attr.aria-checked]="ligado()"
      [attr.aria-label]="rotuloAcessivel()"
      [class.ligado]="ligado()"
      (click)="alterado.emit(!ligado())"
    >
      <span class="bolinha"></span>
    </button>
    @if (comRotulo()) {
      <!-- O texto também alterna (aria-hidden: o botão já anuncia o estado). -->
      <span class="rotulo" [class.ligado]="ligado()" aria-hidden="true" (click)="alterado.emit(!ligado())">{{ ligado() ? rotuloLigado() : rotuloDesligado() }}</span>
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
      background: #cfc8c0;
      cursor: pointer;
      transition: background-color 0.2s ease;
    }
    .toggle:hover {
      background: #bdb4aa;
    }
    .toggle.ligado:hover {
      background: #4a1111;
    }
    .toggle:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.2);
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
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
      transition: transform 0.2s ease;
    }
    .toggle.ligado .bolinha {
      transform: translateX(calc(var(--toggle-largura, 54px) - var(--bolinha) - 8px));
    }
    .rotulo {
      font-size: 13px;
      color: #8a8a8a;
    }
    .rotulo {
      cursor: pointer;
      user-select: none;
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
  /** Nome lido pelo leitor de tela quando não há texto visível ao lado (ex.: "Ativo: Maria"). */
  readonly rotuloAcessivel = input<string | null>(null);
  readonly alterado = output<boolean>();
}
