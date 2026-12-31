import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert, lucideX } from '@ng-icons/lucide';

/**
 * Janela modal do sistema. O Angular CDK prende o foco dentro dela (Tab não escapa para a página),
 * foca o primeiro campo ao abrir e devolve o foco ao botão que abriu ao fechar; Esc fecha.
 */
@Component({
  selector: 'app-modal',
  imports: [NgIcon, A11yModule],
  template: `
    <div class="fundo" (click)="fechar.emit()">
      <div class="janela" [style.width.px]="largura()" [class.sem-rolagem]="!rolagem()" [class.quadrada]="pergunta() || aviso()" [class.aviso]="aviso()" role="dialog" aria-modal="true" [attr.aria-labelledby]="idTitulo"
        cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (keydown.escape)="fechar.emit()" (click)="$event.stopPropagation()">
        @if (aviso()) {
          <ng-icon class="atencao" name="lucideTriangleAlert" aria-hidden="true" />
        }
        <header>
          <h2 [id]="idTitulo">{{ titulo() }}</h2>
          <button type="button" class="fechar" aria-label="Fechar" (click)="fechar.emit()">
            <ng-icon name="lucideX" />
          </button>
        </header>
        @if (contexto()) {
          <p class="contexto">{{ contexto() }}</p>
        }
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
      -webkit-backdrop-filter: blur(8px);
      backdrop-filter: blur(8px);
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
      border: 1px solid #e5ddd3;
      border-radius: 16px;
      background: #fff;
      box-shadow: 0 24px 60px rgba(40, 20, 15, 0.22);
      box-sizing: border-box;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    /* Título fixo no topo enquanto a janela rola (os avisos têm o ícone em cima e ficam como estão). */
    .janela:not(.aviso) header {
      position: sticky;
      top: -24px;
      z-index: 2;
      margin: -24px -28px 16px;
      padding: 24px 28px 12px;
      border-radius: 15px 15px 0 0;
      background: #fff;
    }
    /* Título na serifada editorial dos H1 (o :host vence a regra global dos h2 do admin). */
    :host h2 {
      margin: 0;
      font-family: var(--fonte-titulo);
      font-size: 30px;
      font-weight: 500;
      letter-spacing: -0.015em;
    }
    /* Selo de contexto abaixo do título (ex.: "#029C22 • Carlos Pereira"). */
    .contexto {
      display: inline-flex;
      margin: -8px 0 16px;
      padding: 3px 10px;
      border: 1px solid #e5ddd3;
      border-radius: 999px;
      background: var(--creme, #f6f1ea);
      color: #5f574c;
      font-size: 12.5px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .aviso .contexto {
      margin-inline: auto;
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
      :host h2 {
        font-size: 26px;
      }
      .janela:not(.aviso) header {
        top: -20px;
        margin: -20px -16px 16px;
        padding: 20px 16px 12px;
      }
    }
    /* Modais de pergunta: a janela cresce para o título caber numa linha só. */
    .janela.quadrada {
      width: max-content;
      min-width: 420px;
    }
    :host .quadrada h2 {
      font-size: 23px;
      white-space: nowrap;
    }
    .quadrada header {
      gap: 20px;
    }
    @media (max-width: 767px) {
      .janela.quadrada {
        width: 100%;
        min-width: 0;
      }
      :host .quadrada h2 {
        white-space: normal;
      }
    }
    .janela.aviso {
      position: relative;
      text-align: center;
    }
    .atencao {
      display: block;
      margin: 4px auto 12px;
      font-size: 40px;
      color: var(--cor-marca, #5c1616);
    }
    .aviso header {
      justify-content: center;
    }
    :host .aviso h2 {
      padding: 0 28px;
    }
    .aviso .fechar {
      position: absolute;
      top: 14px;
      right: 14px;
    }
    .fechar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: #6b6259;
      cursor: pointer;
      font-size: 20px;
    }
    .fechar:hover {
      background: var(--creme, #f6f1ea);
      color: var(--vinho, #5c1616);
    }
  `,
  viewProviders: [provideIcons({ lucideTriangleAlert, lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalComponent {
  private static proximoId = 0;
  /** Id do título, para o leitor de tela anunciar o nome da janela. */
  protected readonly idTitulo = `modal-titulo-${ModalComponent.proximoId++}`;
  readonly titulo = input.required<string>();
  /** Texto curto de contexto mostrado num selo abaixo do título. */
  readonly contexto = input<string>('');
  /** Largura da janela em px (padrão: 860). */
  readonly largura = input<number | null>(null);
  /** Com rolagem desligada, conteúdo que sai da janela (ex.: lista suspensa) aparece por cima. */
  readonly rolagem = input(true);
  readonly pergunta = input(false);
  readonly aviso = input(false);
  readonly fechar = output<void>();
}
