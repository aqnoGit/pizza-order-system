import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideConciergeBell } from '@ng-icons/lucide';
import { liberarAlertaPronto, tocarAlertaPronto } from '../../core/notificacoes/alerta-pronto';
import { PedidoPronto, PedidosProntosService } from '../../core/notificacoes/pedidos-prontos.service';
import { SnackbarComponent } from '../../shared/snackbar/snackbar.component';

/** Avisa o garçom em qualquer tela do app quando um pedido fica pronto. */
@Component({
  selector: 'app-garcom-layout',
  imports: [RouterOutlet, SnackbarComponent, NgIcon],
  viewProviders: [provideIcons({ lucideConciergeBell })],
  template: `
    @if (pedidoPronto(); as pedido) {
      <div class="fundo-popup">
        <div class="popup" role="alertdialog" aria-live="assertive">
          <ng-icon name="lucideConciergeBell" class="popup-icone" />
          <p class="popup-titulo">Pedido pronto</p>
          <p class="popup-mesa">{{ rotuloMesa(pedido.numeroMesa) }}</p>
          <button type="button" class="botao-ok botao-ok-largo" (click)="fecharPedidoPronto()">OK</button>
        </div>
      </div>
    }
    <router-outlet />
    <app-snackbar />
  `,
  styles: `
    .fundo-popup { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0, 0, 0, 0.4); }
    .popup { width: 100%; max-width: 300px; box-sizing: border-box; padding: 24px; border-radius: 16px; background: #fff; text-align: center; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25); }
    .popup-icone { display: inline-block; font-size: 40px; color: var(--cor-marca); }
    .popup-titulo { margin: 12px 0 4px; font-size: 14px; letter-spacing: 1px; text-transform: uppercase; color: var(--cor-texto-secundario); }
    .popup-mesa { margin: 0 0 8px; font-family: var(--fonte-titulo); font-size: 32px; color: var(--cor-marca); }
    .botao-ok { height: 48px; padding: 0 24px; border: none; border-radius: 10px; background: var(--cor-marca); color: #fff; font: inherit; font-size: 16px; cursor: pointer; }
    .botao-ok-largo { min-width: 120px; height: 40px; font-weight: 600; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GarcomLayoutComponent {
  protected readonly pedidoPronto = signal<PedidoPronto | null>(null);

  constructor() {
    liberarAlertaPronto();
    inject(PedidosProntosService)
      .escutar()
      .pipe(takeUntilDestroyed())
      .subscribe((pedido) => {
        this.pedidoPronto.set(pedido);
        tocarAlertaPronto();
      });
  }

  protected fecharPedidoPronto(): void {
    this.pedidoPronto.set(null);
  }

  protected rotuloMesa(numero: number): string {
    return `Mesa ${numero < 10 ? '0' + numero : numero}`;
  }
}
