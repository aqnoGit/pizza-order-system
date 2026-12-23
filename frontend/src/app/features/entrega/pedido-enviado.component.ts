import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Confirmação logo depois de "Fazer pedido", enquanto os detalhes do pedido carregam. */
@Component({
  selector: 'app-pedido-enviado',
  template: `
    <section class="enviado" role="status">
      <svg class="selo" viewBox="-16 -16 96 96" aria-hidden="true">
        <circle class="onda" cx="32" cy="32" r="30" />
        <g class="raios">
          <path d="M32 -5v-8" pathLength="1" transform="rotate(0 32 32)" />
          <path d="M32 -5v-8" pathLength="1" transform="rotate(45 32 32)" />
          <path d="M32 -5v-8" pathLength="1" transform="rotate(90 32 32)" />
          <path d="M32 -5v-8" pathLength="1" transform="rotate(135 32 32)" />
          <path d="M32 -5v-8" pathLength="1" transform="rotate(180 32 32)" />
          <path d="M32 -5v-8" pathLength="1" transform="rotate(225 32 32)" />
          <path d="M32 -5v-8" pathLength="1" transform="rotate(270 32 32)" />
          <path d="M32 -5v-8" pathLength="1" transform="rotate(315 32 32)" />
        </g>
        <circle class="anel" cx="32" cy="32" r="29" pathLength="1" transform="rotate(-90 32 32)" />
        <circle class="fundo" cx="32" cy="32" r="30" />
        <path class="check" d="M20 33.500 28.500 42 45 24" pathLength="1" />
      </svg>
      <h1>Pedido enviado com sucesso!</h1>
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
      width: 144px;
      height: 144px;
      overflow: visible;
    }
    /* Em sequência, depois que a tela termina de deslizar: o anel se desenha, enche, o check risca
       e saem a onda e os raios. */
    .anel,
    .check,
    .raios path {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 1 2;
    }
    .anel {
      stroke: var(--cor-marca, #5c1616);
      stroke-width: 2.5;
      animation: riscar 0.45s 0.3s ease-in-out both;
    }
    .fundo,
    .onda {
      fill: var(--cor-marca, #5c1616);
      transform-box: fill-box;
      transform-origin: center;
    }
    .fundo {
      animation: encher 0.42s 0.68s cubic-bezier(0.3, 1.6, 0.5, 1) both;
    }
    .check {
      stroke: #fff;
      stroke-width: 5;
      animation: riscar 0.34s 0.92s ease-out both;
    }
    .onda {
      opacity: 0;
      animation: espalhar 0.7s 1.08s ease-out;
    }
    .raios path {
      stroke: var(--cor-marca, #5c1616);
      stroke-width: 3;
      opacity: 0;
      animation: disparar 0.55s 1.1s ease-out;
    }
    h1 {
      margin: 0;
      font-family: var(--fonte-titulo, serif);
      font-size: 24px;
      font-weight: 600;
      color: #1f1f1f;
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
    @keyframes riscar {
      from {
        stroke-dashoffset: 1;
        opacity: 0;
      }
      1% {
        opacity: 1;
      }
      to {
        stroke-dashoffset: 0;
        opacity: 1;
      }
    }
    @keyframes encher {
      from {
        transform: scale(0);
      }
      to {
        transform: scale(1);
      }
    }
    @keyframes espalhar {
      from {
        opacity: 0.35;
        transform: scale(1);
      }
      to {
        opacity: 0;
        transform: scale(1.55);
      }
    }
    @keyframes disparar {
      0% {
        opacity: 1;
        stroke-dashoffset: 1;
      }
      50% {
        opacity: 1;
        stroke-dashoffset: 0;
      }
      100% {
        opacity: 0;
        stroke-dashoffset: -1;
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
      .anel,
      .fundo,
      .check,
      .onda,
      .raios path,
      .barra::after {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PedidoEnviadoComponent {}
