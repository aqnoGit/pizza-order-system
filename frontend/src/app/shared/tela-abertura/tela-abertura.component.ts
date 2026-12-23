import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TresPontosComponent } from '../tres-pontos/tres-pontos.component';

/**
 * Foto de abertura com a logo por cima. A logo usa % da tela (largura e distância do topo),
 * então fica igual na prévia do admin e no celular do cliente.
 */
@Component({
  selector: 'app-tela-abertura',
  imports: [TresPontosComponent],
  template: `
    @if (imagem(); as src) {
      <img class="foto" [src]="src" alt="" />
    }
    <div class="veu"></div>
    <img class="logo" src="logo-branca.png" alt="" [style.width.%]="logoLargura()" [style.top.%]="logoTopo()" />
    @if (carregando()) {
      <app-tres-pontos class="carregando" />
    }
  `,
  styles: `
    :host { position: relative; display: block; overflow: hidden; background: #5c1616; container-type: size; }
    .foto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .veu { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.4) 100%); }
    .logo { position: absolute; left: 50%; height: auto; transform: translateX(-50%); }
    .carregando { position: absolute; left: 50%; bottom: 6%; height: auto; color: #fff; transform: translateX(-50%); --ponto: 2.2cqw; --ponto-espaco: 3cqw; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TelaAberturaComponent {
  readonly imagem = input<string | null>(null);
  readonly logoLargura = input(34);
  readonly logoTopo = input(6);
  readonly carregando = input(false);
}
