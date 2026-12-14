import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Foto de abertura com a logo por cima. A logo usa % da tela (largura e distância do topo),
 * então fica igual na prévia do admin e no celular do cliente.
 */
@Component({
  selector: 'app-tela-abertura',
  template: `
    @if (imagem(); as src) {
      <img class="foto" [src]="src" alt="" />
    }
    <div class="veu"></div>
    <img class="logo" src="logo-branca.png" alt="" [style.width.%]="logoLargura()" [style.top.%]="logoTopo()" />
    @if (carregando()) {
      <span class="carregando"><span></span><span></span><span></span></span>
    }
  `,
  styles: `
    :host { position: relative; display: block; overflow: hidden; background: #5c1616; container-type: size; }
    .foto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .veu { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.4) 100%); }
    .logo { position: absolute; left: 50%; height: auto; transform: translateX(-50%); }
    .carregando { position: absolute; left: 50%; bottom: 6%; display: flex; gap: 3cqw; transform: translateX(-50%); }
    .carregando span { width: 2.2cqw; height: 2.2cqw; border-radius: 50%; background: #fff; animation: pulo 1s infinite ease-in-out; }
    .carregando span:nth-child(2) { animation-delay: 0.15s; }
    .carregando span:nth-child(3) { animation-delay: 0.3s; }
    @keyframes pulo { 0%, 80%, 100% { opacity: 0.35; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1); } }
    @media (prefers-reduced-motion: reduce) { .carregando span { animation: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TelaAberturaComponent {
  readonly imagem = input<string | null>(null);
  readonly logoLargura = input(34);
  readonly logoTopo = input(6);
  readonly carregando = input(false);
}
