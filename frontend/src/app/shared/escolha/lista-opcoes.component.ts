import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MoedaPipe } from '../moeda.pipe';
import { BolinhaComponent } from './bolinha.component';

export interface OpcaoLista {
  id: string;
  nome: string;
  descricao?: string | null;
  /** Sem preço, a linha mostra só o nome. */
  preco?: number;
  /** Valor em pontos, no lugar do preço (cardápio de pontos). */
  pontos?: number;
  /** Parte em dinheiro junto dos pontos. */
  dinheiro?: number;
}

@Component({
  selector: 'app-lista-opcoes',
  imports: [BolinhaComponent, MoedaPipe],
  host: { '[class.compacta]': 'compacta()' },
  template: `
    <ul>
      @for (opcao of opcoes(); track opcao.id) {
        @let ativa = selecionados().includes(opcao.id);
        <li>
          <button type="button" class="opcao" [class.ativa]="ativa" [attr.aria-pressed]="ativa" [disabled]="bloqueada(opcao.id)" (click)="escolher.emit(opcao.id)">
            <span class="nome">{{ opcao.nome }}</span>
            @if (opcao.descricao) {
              <span class="descricao">{{ opcao.descricao }}</span>
            }
            @if (opcao.pontos !== undefined) {
              <span class="preco">
                {{ opcao.pontos.toLocaleString('pt-BR') }} pts
                @if (opcao.dinheiro) {
                  + {{ opcao.dinheiro | moeda }}
                }
              </span>
            } @else if (opcao.preco !== undefined) {
              <span class="preco">{{ opcao.preco | moeda }}</span>
            }
            <app-bolinha class="bolinha" [marcada]="ativa" />
          </button>
        </li>
      } @empty {
        <li class="vazio">{{ textoVazio() }}</li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }
    ul {
      display: flex;
      flex-direction: column;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li + li {
      border-top: 1px solid #f2ede5;
    }
    .opcao {
      display: grid;
      grid-template-columns: 1fr auto auto;
      column-gap: 12px;
      row-gap: 2px;
      align-items: center;
      width: 100%;
      padding: 12px 14px;
      box-sizing: border-box;
      border: none;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    :host(.compacta) .opcao {
      padding: 10px 14px;
    }
    .opcao:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .bolinha {
      grid-column: 3;
      grid-row: 1 / span 2;
    }
    .nome {
      grid-column: 1;
      font-weight: 600;
      color: #2a2a2a;
    }
    /* Sem descrição, o nome fica no meio da linha, alinhado ao preço. */
    .nome:not(:has(+ .descricao)) {
      grid-row: 1 / span 2;
    }
    .descricao {
      grid-column: 1;
      font-size: 12px;
      color: #6b6b6b;
    }
    .preco {
      grid-column: 2;
      grid-row: 1 / span 2;
      font-size: 15px;
      font-weight: 700;
      color: var(--cor-marca, #5c1616);
    }
    :host(.compacta) .nome,
    :host(.compacta) .preco {
      font-size: 14px;
    }
    .vazio {
      padding: 12px 0;
      color: #6b6b6b;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListaOpcoesComponent {
  readonly opcoes = input.required<OpcaoLista[]>();
  readonly selecionados = input<string[]>([]);
  readonly limite = input(1);
  readonly compacta = input(false);
  readonly textoVazio = input('Nada encontrado.');
  readonly escolher = output<string>();

  protected bloqueada(id: string): boolean {
    return this.limite() > 1 && !this.selecionados().includes(id) && this.selecionados().length >= this.limite();
  }
}
