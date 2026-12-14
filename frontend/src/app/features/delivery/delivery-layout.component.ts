import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ROTAS } from '../../core/config/caminhos';
import { SnackbarComponent } from '../../shared/snackbar/snackbar.component';

@Component({
  selector: 'app-delivery-layout',
  imports: [RouterOutlet, SnackbarComponent],
  template: `
    <header>
      <img src="logo-pede-pizza.png" alt="Pede Pizza" />
      <button type="button" (click)="sair()">Sair</button>
    </header>
    <main>
      <router-outlet />
    </main>
    <app-snackbar />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100vh;
      background: #f5f0e8;
      font-family: var(--fonte-base);
      color: #2a2a2a;
    }
    header {
      display: grid;
      flex: none;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      padding: 8px 32px;
      background: var(--cor-marca, #5c1616);
    }
    img {
      grid-column: 2;
      height: 44px;
      filter: brightness(0) invert(1);
    }
    button {
      justify-self: end;
      height: 44px;
      padding: 0 16px;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: #fff;
      font: inherit;
      font-size: 18px;
      font-weight: 600;
      cursor: pointer;
    }
    button:hover {
      background: rgba(0, 0, 0, 0.25);
    }
    main {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
      overflow-y: auto;
    }
    main,
    main ::ng-deep * {
      scrollbar-width: none;
    }
    @media (max-width: 767px) {
      header {
        padding: 8px 12px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected sair(): void {
    this.auth.sair();
    void this.router.navigateByUrl(ROTAS.login);
  }
}
