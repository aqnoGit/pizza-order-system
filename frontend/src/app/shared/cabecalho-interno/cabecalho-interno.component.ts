import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMenu } from '@ng-icons/lucide';

@Component({
  selector: 'app-cabecalho-interno',
  imports: [NgIcon],
  templateUrl: './cabecalho-interno.component.html',
  styleUrl: './cabecalho-interno.component.scss',
  viewProviders: [provideIcons({ lucideMenu })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CabecalhoInternoComponent {
  readonly sair = output<void>();

  protected readonly menuAberto = signal(false);

  protected alternarMenu(): void {
    this.menuAberto.update((aberto) => !aberto);
  }

  protected fecharMenu(): void {
    this.menuAberto.set(false);
  }

  protected sairDoMenu(): void {
    this.fecharMenu();
    this.sair.emit();
  }
}
