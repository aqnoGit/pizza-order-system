import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Contorno da tela enquanto a API responde, no lugar de "Carregando...".
 * "lista": linhas com nome, detalhe e valor; "pedido": título, etapas e resumo;
 * "pontos": o saldo e, embaixo, a lista.
 */
@Component({
  selector: 'app-esqueleto',
  host: { role: 'status', '[attr.aria-label]': 'rotulo()' },
  template: `
    @if (tipo() === 'pedido') {
      <span class="forma titulo"></span>
      <span class="forma curta"></span>
      @for (etapa of [1, 2, 3, 4]; track etapa) {
        <div class="etapa"><span class="forma bola"></span><span class="forma media"></span></div>
      }
      <span class="forma caixa"></span>
      <span class="forma secao"></span>
      @for (linha of [1, 2, 3]; track linha) {
        <div class="par"><span class="forma media"></span><span class="forma valor"></span></div>
      }
    } @else {
      @if (tipo() === 'pontos') {
        <span class="forma curta"></span>
        <span class="forma saldo"></span>
        <span class="forma longa"></span>
        <span class="forma secao"></span>
      }
      @for (linha of [1, 2, 3, 4, 5]; track linha) {
        <div class="item">
          <div class="textos"><span class="forma media"></span><span class="forma longa"></span></div>
          <span class="forma valor"></span>
        </div>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 18px;
      padding: 16px 0;
    }
    .forma {
      display: block;
      height: 14px;
      border-radius: 7px;
      background: linear-gradient(90deg, #ece6dd 25%, #f8f5f0 50%, #ece6dd 75%) 0 0 / 300% 100%;
      animation: brilho 1.4s linear infinite;
    }
    .titulo {
      width: 72%;
      height: 30px;
      border-radius: 10px;
    }
    .saldo {
      width: 46%;
      height: 38px;
      border-radius: 10px;
    }
    .secao {
      width: 34%;
      height: 22px;
    }
    .curta {
      width: 22%;
    }
    .media {
      width: 52%;
    }
    .longa {
      width: 84%;
      height: 11px;
    }
    .valor {
      flex: none;
      width: 68px;
    }
    .bola {
      flex: none;
      width: 28px;
      height: 28px;
      border-radius: 50%;
    }
    .caixa {
      height: 44px;
      border-radius: 10px;
    }
    .etapa {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .par,
    .item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .item {
      padding-bottom: 18px;
      border-bottom: 1px solid #f2ede5;
    }
    .textos {
      display: grid;
      flex: 1;
      gap: 9px;
    }
    @keyframes brilho {
      from {
        background-position: 100% 0;
      }
      to {
        background-position: 0 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .forma {
        animation: none;
        background: #ece6dd;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EsqueletoComponent {
  readonly rotulo = input('Carregando');
  readonly tipo = input<'lista' | 'pedido' | 'pontos'>('lista');
}
