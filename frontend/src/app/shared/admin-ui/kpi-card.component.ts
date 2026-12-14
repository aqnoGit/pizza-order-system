import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDownRight,
  lucideArrowUpRight,
  lucideBanknote,
  lucideClock,
  lucideClipboardList,
  lucideReceipt,
  lucideUsers,
  lucideWallet,
} from '@ng-icons/lucide';

@Component({
  selector: 'app-kpi-card',
  imports: [NgIcon],
  template: `
    <div class="topo">
      <p class="rotulo">{{ rotulo() }}</p>
      @if (icone()) {
        <ng-icon [name]="icone()" class="icone" />
      }
    </div>
    <p class="valor">{{ valor() }}</p>
    @if (nota()) {
      <p class="nota">{{ nota() }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
      padding: var(--kpi-padding, 18px 20px);
      border-radius: 12px;
      background: #fff;
      box-sizing: border-box;
    }
    .topo {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    .rotulo {
      margin: 0;
      font-size: var(--kpi-rotulo, 15px);
      color: #6b6b6b;
    }
    .icone {
      font-size: 18px;
      color: var(--vinho, #5c1616);
    }
    .valor {
      margin: 0;
      font-size: var(--kpi-valor, 30px);
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .nota {
      margin: 4px 0 0;
      font-size: 14px;
      color: #8a8a8a;
    }
  `,
  viewProviders: [provideIcons({ lucideArrowDownRight, lucideArrowUpRight, lucideBanknote, lucideClock, lucideClipboardList, lucideReceipt, lucideUsers, lucideWallet })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCardComponent {
  readonly rotulo = input.required<string>();
  readonly valor = input.required<string>();
  readonly nota = input<string>('');
  readonly icone = input<string>('');
}
