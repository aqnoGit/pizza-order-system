import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Os três pontinhos da tela de abertura, para o botão que está esperando a API. Usam a cor do texto;
 * --ponto e --ponto-espaco mudam o tamanho e a distância.
 */
@Component({
  selector: 'app-tres-pontos',
  host: { role: 'status', '[attr.aria-label]': 'rotulo()' },
  template: '<span></span><span></span><span></span>',
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--ponto-espaco, 8px);
      height: 1em;
      vertical-align: middle;
    }
    span {
      width: var(--ponto, 8px);
      height: var(--ponto, 8px);
      border-radius: 50%;
      background: currentColor;
      animation: pulo 1s infinite ease-in-out;
    }
    span:nth-child(2) {
      animation-delay: 0.15s;
    }
    span:nth-child(3) {
      animation-delay: 0.3s;
    }
    @keyframes pulo {
      0%,
      80%,
      100% {
        opacity: 0.35;
        transform: scale(0.8);
      }
      40% {
        opacity: 1;
        transform: scale(1);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      span {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TresPontosComponent {
  readonly rotulo = input('Carregando');
}
