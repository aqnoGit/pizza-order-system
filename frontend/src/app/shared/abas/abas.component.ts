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
    <nav class="abas" [style.grid-template-columns]="'repeat(' + abas().length + ', 1fr)'">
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
    .abas {
      display: grid;
      height: 100%;
      box-sizing: border-box;
      padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
      background: #fff;
      border-top: 1px solid #eee;
    }
    .aba {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 4px 0;
      color: #a0a4ab;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
    }
    .aba ng-icon {
      font-size: 26px;
    }
    .aba.ativa {
      color: var(--cor-marca, #a13337);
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
