import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';

interface ItemPagina {
  numero: number | null;
}

/**
 * Paginação padrão do admin: texto à esquerda (opcional), setas e até 5 números
 * de página; onde há páginas ocultas entram reticências.
 *
 * Uso: <app-paginacao [rotulo]="..." [pagina]="pagina()" [totalPaginas]="total()" (mudarPagina)="irPara($event)" />
 */
@Component({
  selector: 'app-paginacao',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  template: `
    <div class="rodape-paginacao">
      @if (rotulo()) {
        <p class="rodape">{{ rotulo() }}</p>
      }
      <nav class="paginas" aria-label="Paginação">
        <button type="button" [disabled]="pagina() === 1" (click)="mudarPagina.emit(pagina() - 1)" aria-label="Página anterior">
          <ng-icon name="lucideChevronLeft" />
        </button>
        @for (item of paginas(); track $index) {
          @if (item.numero === null) {
            <span class="reticencias">…</span>
          } @else {
            <button type="button" [class.ativa]="item.numero === pagina()" (click)="mudarPagina.emit(item.numero!)">
              {{ item.numero }}
            </button>
          }
        }
        <button
          type="button"
          [disabled]="pagina() === totalPaginas()"
          (click)="mudarPagina.emit(pagina() + 1)"
          aria-label="Próxima página"
        >
          <ng-icon name="lucideChevronRight" />
        </button>
      </nav>
    </div>
  `,
  styles: `
    .rodape-paginacao {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-top: 14px;
    }
    .rodape {
      margin: 0;
      font-size: 14px;
      color: #6b6b6b;
    }
    .paginas {
      display: flex;
      gap: 8px;
      margin-left: auto;
    }
    .paginas button {
      min-width: 34px;
      height: 34px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid #e0d8cb;
      border-radius: 8px;
      background: #fff;
      color: #2a2a2a;
      font: inherit;
      font-size: 14px;
      cursor: pointer;
    }
    .paginas button.ativa {
      border-color: var(--vinho, #5c1616);
      background: var(--vinho, #5c1616);
      color: #fff;
    }
    .paginas button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .paginas .reticencias {
      min-width: 34px;
      height: 34px;
      line-height: 34px;
      text-align: center;
      color: #6b6b6b;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginacaoComponent {
  readonly rotulo = input('');
  readonly pagina = input.required<number>();
  readonly totalPaginas = input.required<number>();
  readonly mudarPagina = output<number>();

  /** No máximo 5 números de página; onde há páginas ocultas entram reticências (numero === null). */
  protected readonly paginas = computed<ItemPagina[]>(() => {
    const total = this.totalPaginas();
    const atual = this.pagina();
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => ({ numero: i + 1 }));
    }
    const inicio = Math.max(2, atual - 1);
    const fim = Math.min(total - 1, atual + 1);
    const itens: ItemPagina[] = [{ numero: 1 }];
    if (inicio > 2) {
      itens.push({ numero: null });
    }
    for (let p = inicio; p <= fim; p++) {
      itens.push({ numero: p });
    }
    if (fim < total - 1) {
      itens.push({ numero: null });
    }
    itens.push({ numero: total });
    return itens;
  });
}
