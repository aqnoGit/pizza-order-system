import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucideBellOff, lucideConciergeBell } from '@ng-icons/lucide';
import { liberarAlertaPronto, tocarAlertaPronto } from '../../core/notificacoes/alerta-pronto';
import { AvisosPushService } from '../../core/notificacoes/avisos-push.service';
import { PedidoPronto, PedidosProntosService } from '../../core/notificacoes/pedidos-prontos.service';
import { SnackbarComponent } from '../../shared/snackbar/snackbar.component';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';

/** Avisa o garçom em qualquer tela do app quando um pedido fica pronto. */
@Component({
  selector: 'app-garcom-layout',
  imports: [RouterOutlet, SnackbarComponent, NgIcon],
  viewProviders: [provideIcons({ lucideConciergeBell, lucideBell, lucideBellOff })],
  template: `
    @switch (avisos.estado()) {
      @case ('desligado') {
        <div class="faixa-avisos">
          <ng-icon name="lucideBell" class="faixa-icone" />
          <span>Receba o aviso de pedido pronto com o celular bloqueado.</span>
          <button type="button" class="faixa-botao" [disabled]="avisos.ativando()" (click)="ativarAvisos()">Ativar</button>
        </div>
      }
      @case ('bloqueado') {
        <div class="faixa-avisos">
          <ng-icon name="lucideBellOff" class="faixa-icone" />
          <span>Avisos bloqueados. Libere as notificações deste site nas configurações do navegador.</span>
        </div>
      }
      @case ('instalar') {
        <div class="faixa-avisos">
          <ng-icon name="lucideBell" class="faixa-icone" />
          <span>No iPhone, adicione o app à Tela de Início para receber os avisos.</span>
        </div>
      }
    }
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
    .faixa-avisos { display: flex; align-items: center; gap: 10px; padding: 10px 16px; background: #fff; border-bottom: 1px solid #efe9df; font-size: 14px; color: #2a2a2a; }
    .faixa-avisos span { flex: 1; }
    .faixa-icone { flex: none; font-size: 20px; color: var(--cor-marca); }
    .faixa-botao { flex: none; height: 36px; padding: 0 16px; border: none; border-radius: 8px; background: var(--cor-marca); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
    .faixa-botao:disabled { opacity: 0.6; }
    .fundo-popup { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0, 0, 0, 0.45); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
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
  protected readonly avisos = inject(AvisosPushService);
  private readonly snackbar = inject(SnackbarService);

  constructor() {
    void this.avisos.verificar();
    liberarAlertaPronto();
    inject(PedidosProntosService)
      .escutar()
      .pipe(takeUntilDestroyed())
      .subscribe((pedido) => {
        this.pedidoPronto.set(pedido);
        tocarAlertaPronto();
      });
  }

  protected async ativarAvisos(): Promise<void> {
    const erro = await this.avisos.ativar();
    if (erro) {
      this.snackbar.mostrar(erro);
    }
  }

  protected fecharPedidoPronto(): void {
    this.pedidoPronto.set(null);
  }

  protected rotuloMesa(numero: number): string {
    return `Mesa ${numero < 10 ? '0' + numero : numero}`;
  }
}
