import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert, lucideX } from '@ng-icons/lucide';

@Component({
  selector: 'app-modal',
  imports: [NgIcon],
  template: `
    <div class="fundo" (click)="fechar.emit()">
      <div class="janela" [class.sem-rolagem]="!rolagem()" [class.quadrada]="pergunta() || aviso()" [class.aviso]="aviso()" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        @if (aviso()) {
          <ng-icon class="atencao" name="lucideTriangleAlert" aria-hidden="true" />
        }
        <header>
          <h2>{{ titulo() }}</h2>
          <button type="button" class="fechar" aria-label="Fechar" (click)="fechar.emit()">
            <ng-icon name="lucideX" />
          </button>
        </header>
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    .fundo {
      position: fixed;
      inset: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.45);
    }
    .janela.sem-rolagem {
      overflow: visible;
    }
    .janela {
      width: 860px;
      max-width: 94vw;
      max-height: 90vh;
      overflow-y: auto;
      padding: 24px 28px;
      border-radius: 12px;
      background: #fff;
      box-sizing: border-box;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    h2 {
      margin: 0;
      font-family: var(--fonte-titulo);
      font-size: 32px;
      font-weight: 400;
    }
    @media (max-width: 767px) {
      .fundo {
        align-items: center;
        padding: 16px;
        box-sizing: border-box;
      }
      .janela {
        width: 100%;
        max-width: 100%;
        max-height: calc(100vh - 32px);
        padding: 20px 16px;
        border-radius: 16px;
      }
      h2 {
        font-size: 26px;
      }
    }
    .janela.quadrada {
      width: 420px;
    }
    .quadrada h2 {
      font-size: 22px;
    }
    .janela.aviso {
      position: relative;
      text-align: center;
    }
    .atencao {
      display: block;
      margin: 4px auto 12px;
      font-size: 40px;
      color: var(--cor-marca, #a13337);
    }
    .aviso header {
      justify-content: center;
    }
    .aviso h2 {
      text-wrap: balance;
    }
    .aviso .fechar {
      position: absolute;
      top: 14px;
      right: 14px;
    }
    .fechar {
      border: none;
      background: transparent;
      cursor: pointer;
      font-size: 24px;
    }
  `,
  viewProviders: [provideIcons({ lucideTriangleAlert, lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalComponent {
  readonly titulo = input.required<string>();
  /** Com rolagem desligada, conteúdo que sai da janela (ex.: lista suspensa) aparece por cima. */
  readonly rolagem = input(true);
  readonly pergunta = input(false);
  readonly aviso = input(false);
  readonly fechar = output<void>();
}
