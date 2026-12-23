import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Confirmação logo depois de "Fazer pedido", enquanto os detalhes do pedido carregam. */
@Component({
  selector: 'app-pedido-enviado',
  template: `
    <section class="enviado" role="status">
      <svg class="selo" viewBox="0 0 64 64" aria-hidden="true">
        <circle class="fundo" cx="32" cy="32" r="30" />
        <path class="check" d="M20 33.500 28.500 42 45 24" pathLength="1" />
      </svg>
      <h1>Pedido enviado com sucesso!</h1>
      <p>{{ faltaPagar() ? 'Agora falta só o pagamento' : 'A pizzaria já recebeu o seu pedido' }}</p>
      <span class="barra" aria-hidden="true"></span>
      <small>Carregando os detalhes do pedido</small>
    </section>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: center;
      min-height: 60vh;
    }
    .enviado {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 24px 0 48px;
      text-align: center;
    }
    .selo {
      width: 88px;
      height: 88px;
      margin-bottom: 12px;
    }
    .fundo {
      fill: var(--cor-marca, #5c1616);
      transform-origin: center;
      animation: crescer 0.42s cubic-bezier(0.3, 1.5, 0.5, 1) both;
    }
    .check {
      fill: none;
      stroke: #fff;
      stroke-width: 5;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 1;
      animation: riscar 0.36s 0.32s ease-out both;
    }
    h1 {
      margin: 0;
      font-family: var(--fonte-titulo, serif);
      font-size: 24px;
      font-weight: 600;
      color: #1f1f1f;
    }
    p {
      margin: 0;
      font-size: 16px;
      color: #5f5a55;
    }
    small {
      font-size: 13px;
      color: #6e6862;
    }
    .barra {
      position: relative;
      width: 160px;
      height: 4px;
      margin: 24px 0 4px;
      border-radius: 2px;
      background: #eee8df;
      overflow: hidden;
    }
    .barra::after {
      content: '';
      position: absolute;
      inset: 0 60% 0 0;
      border-radius: 2px;
      background: var(--cor-marca, #5c1616);
      animation: correr 1.1s ease-in-out infinite;
    }
    @keyframes crescer {
      from {
        transform: scale(0);
      }
    }
    @keyframes riscar {
      from {
        stroke-dashoffset: 1;
      }
      to {
        stroke-dashoffset: 0;
      }
    }
    @keyframes correr {
      from {
        transform: translateX(-100%);
      }
      to {
        transform: translateX(250%);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .fundo,
      .check,
      .barra::after {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PedidoEnviadoComponent {
  readonly faltaPagar = input(false);
}
