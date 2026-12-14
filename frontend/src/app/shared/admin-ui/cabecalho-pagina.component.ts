import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-cabecalho-pagina',
  template: `
    <div class="textos">
      @if (rotulo()) {
        <p class="rotulo">{{ rotulo() }}</p>
      }
      <h1>{{ titulo() }}</h1>
      @if (subtitulo()) {
        <p class="subtitulo">{{ subtitulo() }}</p>
      }
    </div>
    <div class="acoes">
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      padding: 28px 32px 20px;
    }
    .rotulo {
      margin: 0 0 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: var(--vinho, #5c1616);
    }
    h1 {
      margin: 0;
      font-family: var(--fonte-titulo);
      font-size: 34px;
      font-weight: 500;
      letter-spacing: -0.015em;
      line-height: 1.15;
    }
    .subtitulo {
      margin: 4px 0 0;
      font-size: 13px;
      color: #6b6b6b;
    }
    .acoes {
      display: flex;
      gap: 10px;
    }
    /* Celular: mesma margem lateral (16px) do conteúdo e título menor. */
    @media (max-width: 767px) {
      :host {
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        padding: 20px 16px 14px;
      }
      h1 {
        font-size: 28px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CabecalhoPaginaComponent {
  readonly rotulo = input<string>('');
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>('');
}
