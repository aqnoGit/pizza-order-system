import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

export interface Aba {
  rotulo: string;
  icone: string;
  rota: string;
  ativaEm: RegExp;
  detalhesVazados?: boolean;
}

@Component({
  selector: 'app-abas',
  imports: [NgIcon, RouterLink],
  template: `
    <nav class="abas">
      @for (aba of abas(); track aba.rota) {
        @let ativa = aba.ativaEm.test(caminho());
        <a
          class="aba"
          [class.ativa]="ativa"
          [class.vazada]="aba.detalhesVazados"
          [routerLink]="aba.rota"
          [attr.aria-current]="ativa ? 'page' : null"
        >
          <ng-icon [name]="aba.icone" />
          <span>{{ aba.rotulo }}</span>
        </a>
      }
    </nav>
  `,
  styles: `
    :host {
      display: block;
    }
    /* As abas vão de ponta a ponta, na mesma largura da barra "Ver sacola" (560px, 16px de margem):
       a primeira encosta na esquerda e a última na direita, como o ícone e o valor da sacola. */
    .abas {
      display: flex;
      justify-content: space-between;
      height: 100%;
      box-sizing: border-box;
      padding: 8px max(16px, calc((100% - 560px) / 2)) calc(8px + env(safe-area-inset-bottom));
      background: #fff;
      border-top: 1px solid #eeeae5;
      box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.06);
    }
    .aba {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 4px 0;
      color: #7d7772;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
      transition: color 0.2s ease;
    }
    .aba ng-icon {
      font-size: 26px;
      transition: scale 0.28s cubic-bezier(0.3, 1.6, 0.5, 1);
    }
    .aba.ativa ng-icon {
      scale: 1.1;
    }
    .aba.ativa {
      color: var(--cor-marca, #5c1616);
    }
    .aba.ativa ng-icon ::ng-deep svg {
      fill: currentColor;
    }
    /* Ícones com detalhes por dentro (ex.: sacola): só o contorno, o primeiro traço, fica cheio;
       os outros aparecem em branco por cima, senão o ícone ativo vira um borrão. */
    .aba.ativa.vazada ng-icon ::ng-deep svg > :not(:first-child) {
      stroke: #fff;
      fill: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AbasComponent {
  readonly abas = input.required<Aba[]>();
  readonly caminho = input.required<string>();
}
