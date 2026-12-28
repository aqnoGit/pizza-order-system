import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';

@Component({
  selector: 'app-titulo-pagina',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideX })],
  host: { '[class.fixo]': 'fixo()' },
  template: `
    <h1 [class.com-linha]="comLinha()">
      <span class="texto"><ng-content /></span>
      @if (comFechar()) {
        <button type="button" class="fechar" aria-label="Fechar" (click)="fechar.emit()">
          <ng-icon name="lucideX" />
        </button>
      }
    </h1>
  `,
  styles: `
    :host {
      display: block;
    }
    :host(.fixo) {
      /* flow-root: a margem de baixo do título fica dentro do fundo branco, sem deixar a lista aparecer. */
      display: flow-root;
      position: sticky;
      top: -16px;
      z-index: 3;
      margin: -16px -16px 0;
      padding: 16px 16px 0;
      background: #fff;
    }
    h1 {
      margin: 8px 0 16px;
      font-family: var(--fonte-titulo, serif);
      font-size: 26px;
      font-weight: 400;
    }
    h1 {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .texto {
      flex: 1;
    }
    .fechar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      width: 32px;
      height: 32px;
      margin-right: 0;
      border: none;
      background: none;
      color: #6b6b6b;
      font-size: 24px;
      cursor: pointer;
    }
    h1.com-linha {
      margin: 0 0 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid #eeeeee;
    }
    :host(.fixo) h1.com-linha {
      margin-bottom: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TituloPaginaComponent {
  readonly comLinha = input(false);
  readonly fixo = input(false);
  readonly comFechar = input(false);
  readonly fechar = output<void>();

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const destroy = inject(DestroyRef);
    // Título fixo: guarda a altura que ele ocupa no topo, para as faixas fixas logo abaixo
    // (busca de sabores) grudarem exatamente embaixo dele, sem fresta para o conteúdo aparecer.
    afterNextRender(() => {
      if (!this.fixo()) {
        return;
      }
      const raiz = document.documentElement;
      const medir = () => raiz.style.setProperty('--altura-titulo-fixo', `${Math.max(host.offsetHeight - 16, 0)}px`);
      const observador = new ResizeObserver(medir);
      observador.observe(host);
      medir();
      destroy.onDestroy(() => {
        observador.disconnect();
        raiz.style.removeProperty('--altura-titulo-fixo');
      });
    });
  }
}
