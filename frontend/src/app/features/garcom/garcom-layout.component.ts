import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { PedidosProntosService } from '../../core/notificacoes/pedidos-prontos.service';
import { SnackbarComponent } from '../../shared/snackbar/snackbar.component';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';

@Component({
  selector: 'app-garcom-layout',
  imports: [RouterOutlet, SnackbarComponent],
  template: '<router-outlet /><app-snackbar />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GarcomLayoutComponent {
  constructor() {
    const snackbar = inject(SnackbarService);
    inject(PedidosProntosService)
      .escutar()
      .pipe(takeUntilDestroyed())
      .subscribe((pedido) => snackbar.mostrar(`Pedido da mesa ${pedido.numeroMesa} está pronto`));
  }
}
