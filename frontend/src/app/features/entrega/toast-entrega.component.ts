import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';

/**
 * Avisos do delivery (campo que falta, erro ao enviar, item na sacola): descem logo abaixo do cabeçalho,
 * onde o teclado do celular não cobre, e somem sozinhos ou ao toque.
 */
@Component({
  selector: 'app-toast-entrega',
  template: `
    @if (snackbar.mensagem(); as texto) {
      <div class="toast" role="alert" animate.leave="saindo" (click)="snackbar.fechar()">{{ texto }}</div>
    }
  `,
  styles: `
    .toast {
      position: fixed;
      top: 80px;
      left: 16px;
      right: 16px;
      z-index: 90;
      box-sizing: border-box;
      width: fit-content;
      max-width: min(528px, calc(100vw - 32px));
      margin: 0 auto;
      padding: 14px 18px;
      border-radius: 12px;
      background: #2a2a2a;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
      font-size: 15px;
      font-weight: 500;
      line-height: 1.4;
      text-align: center;
      color: #fff;
      cursor: pointer;
      animation: toast-entra 0.32s cubic-bezier(0.22, 0.8, 0.26, 1);
    }
    .toast.saindo {
      animation: toast-sai 0.2s ease-in forwards;
    }
    @keyframes toast-entra {
      from {
        opacity: 0;
        transform: translateY(-20px);
      }
    }
    @keyframes toast-sai {
      to {
        opacity: 0;
        transform: translateY(-20px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .toast,
      .toast.saindo {
        animation-duration: 0.01ms;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastEntregaComponent {
  protected readonly snackbar = inject(SnackbarService);
}
