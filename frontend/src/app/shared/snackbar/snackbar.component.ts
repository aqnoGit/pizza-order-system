import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucideX } from '@ng-icons/lucide';
import { SnackbarService } from './snackbar.service';

@Component({
  selector: 'app-snackbar',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideBell, lucideX })],
  templateUrl: './snackbar.component.html',
  styleUrl: './snackbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SnackbarComponent {
  private readonly snackbar = inject(SnackbarService);

  protected readonly mensagem = this.snackbar.mensagem;

  protected fechar(): void {
    this.snackbar.fechar();
  }
}
