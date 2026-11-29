import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell } from '@ng-icons/lucide';

@Component({
  selector: 'app-topo-admin',
  imports: [NgIcon],
  template: `
    <nav class="trilha" aria-label="Caminho">{{ trilha() }}</nav>
    <div class="direita">
      <span class="data">{{ data() }}</span>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 32px;
      border-bottom: 1px solid #e6dfd3;
      background: #fff;
      font-size: 14px;
      color: #6b6b6b;
    }
    .direita {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .loja {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      background: #e8f4ea;
      color: #2e7d32;
      font-weight: 600;
    }
    .ponto {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #2e7d32;
    }
    .sino {
      font-size: 18px;
      color: #6b6b6b;
    }
  `,
  viewProviders: [provideIcons({ lucideBell })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopoAdminComponent {
  readonly trilha = input<string>('Administração');
  readonly data = input<string>('Sábado, 07 de novembro de 2026');
}
