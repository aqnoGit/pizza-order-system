import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-chip',
  template: `
    <button type="button" class="chip" [class.ativo]="ativo()" (click)="selecionado.emit()">
      <ng-content />
    </button>
  `,
  styles: `
    .chip {
      height: 42px;
      padding: 0 20px;
      border: 1px solid #e0d8cb;
      border-radius: 999px;
      background: #fff;
      color: #2a2a2a;
      font-size: 16px;
      cursor: pointer;
    }
    .chip.ativo {
      border-color: var(--vinho, #5c1616);
      background: var(--vinho, #5c1616);
      color: #fff;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipComponent {
  readonly ativo = input<boolean>(false);
  readonly selecionado = output<void>();
}
