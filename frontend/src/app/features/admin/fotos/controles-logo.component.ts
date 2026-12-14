import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AjusteLogo } from '../../../core/vitrine/fotos-vitrine.service';

/** Controles de tamanho e altura da logo na foto de abertura. */
@Component({
  selector: 'app-controles-logo',
  template: `
    <label class="controle">
      <span>Tamanho da logo</span>
      <input type="range" min="10" max="80" step="1" [value]="ajuste().largura" (input)="mudar('largura', $event)" />
    </label>
    <label class="controle">
      <span>Altura da logo</span>
      <input type="range" min="0" max="90" step="1" [value]="ajuste().topo" (input)="mudar('topo', $event)" />
    </label>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 14px; }
    .controle { display: flex; align-items: center; gap: 12px; font-size: 14px; color: var(--cor-controle, #6b6b6b); }
    .controle span { width: 116px; flex: none; }
    .controle input { flex: 1; accent-color: var(--vinho, #5c1616); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ControlesLogoComponent {
  readonly ajuste = input.required<AjusteLogo>();
  readonly alterado = output<AjusteLogo>();

  protected mudar(campo: keyof AjusteLogo, evento: Event): void {
    this.alterado.emit({ ...this.ajuste(), [campo]: Number((evento.target as HTMLInputElement).value) });
  }
}
