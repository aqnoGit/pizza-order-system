import { ChangeDetectionStrategy, Component, HostListener, computed, input, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';

export interface OpcaoSelect {
  valor: string;
  rotulo: string;
}

/** Lista de seleção no padrão visual do admin: gatilho com borda e lista flutuante em vinho. */
@Component({
  selector: 'app-select',
  imports: [NgIcon],
  template: `
    <span class="rotulo">{{ rotulo() }}</span>
    <div class="caixa">
      <button
        type="button"
        class="gatilho"
        [class.aberto]="aberto()"
        [attr.aria-expanded]="aberto()"
        aria-haspopup="listbox"
        (click)="alternar($event)"
      >
        <span>{{ textoAtual() }}</span>
        <ng-icon name="lucideChevronDown" class="seta" [class.girada]="aberto()" aria-hidden="true" />
      </button>

      @if (aberto()) {
        <ul class="lista" role="listbox">
          @for (o of opcoes(); track o.valor) {
            <li
              role="option"
              [class.ativa]="o.valor === valor()"
              [attr.aria-selected]="o.valor === valor()"
              (click)="escolher(o.valor)"
            >
              {{ o.rotulo }}
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .rotulo {
      display: block;
      margin-bottom: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    .caixa {
      position: relative;
    }
    .gatilho {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      height: 44px;
      padding: 0 14px;
      box-sizing: border-box;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
      color: #2a2a2a;
      text-align: left;
      cursor: pointer;
    }
    .gatilho:hover,
    .gatilho.aberto {
      border-color: var(--vinho, #5c1616);
    }
    .gatilho:focus-visible {
      outline: 2px solid var(--vinho, #5c1616);
      outline-offset: 2px;
    }
    .seta {
      flex-shrink: 0;
      font-size: 16px;
      color: var(--vinho, #5c1616);
      transition: transform 0.15s ease;
    }
    .seta.girada {
      transform: rotate(180deg);
    }
    .lista {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      z-index: 20;
      margin: 0;
      padding: 6px;
      box-sizing: border-box;
      list-style: none;
      background: #fff;
      border: 1px solid #e0d8cb;
      border-radius: 12px;
      box-shadow: 0 12px 28px rgba(42, 42, 42, 0.12);
    }
    .lista li {
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 15px;
      color: #2a2a2a;
      cursor: pointer;
    }
    .lista li:hover {
      background: #f5f0e8;
    }
    .lista li.ativa {
      background: var(--vinho, #5c1616);
      color: #fff;
    }
  `,
  viewProviders: [provideIcons({ lucideChevronDown })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent {
  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<OpcaoSelect[]>();
  readonly valor = input.required<string>();
  readonly alterado = output<string>();

  protected readonly aberto = signal(false);
  protected readonly textoAtual = computed(() => this.opcoes().find((o) => o.valor === this.valor())?.rotulo ?? '');

  protected alternar(evento: Event): void {
    evento.stopPropagation();
    this.aberto.update((aberto) => !aberto);
  }

  protected escolher(valor: string): void {
    this.aberto.set(false);
    if (valor !== this.valor()) {
      this.alterado.emit(valor);
    }
  }

  @HostListener('document:click')
  protected fecharFora(): void {
    this.aberto.set(false);
  }

  @HostListener('document:keydown.escape')
  protected fecharComEsc(): void {
    this.aberto.set(false);
  }
}
