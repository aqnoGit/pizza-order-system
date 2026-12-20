import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { ToggleComponent } from '../../../shared/admin-ui/toggle.component';
import { DIAS_DA_SEMANA, HorarioDia } from '../../../shared/horario/horario-atendimento';

const ABRE_PADRAO = '18:00';
const FECHA_PADRAO = '23:00';

/** Conteúdo do card de horário: uma linha por dia (aberto/fechado, abre, fecha) e o Salvar no rodapé. */
@Component({
  selector: 'app-horario-semana',
  imports: [ToggleComponent, NgIcon],
  viewProviders: [provideIcons({ lucideChevronDown })],
  template: `
    <header class="cabecalho" [class.aberta]="aberta()">
      <button type="button" class="alternar" [attr.aria-expanded]="aberta()" aria-controls="conteudo-horario" (click)="aberta.set(!aberta())">
        <span class="textos-cabecalho">
          <h2>Dias e horários de funcionamento</h2>
        </span>
        <ng-icon class="seta" name="lucideChevronDown" aria-hidden="true" />
      </button>
    </header>

    @if (aberta()) {
    <div id="conteudo-horario">

    <div class="colunas" aria-hidden="true">
      <span>Dia</span>
      <span>Status</span>
      <span>Abre</span>
      <span>Fecha</span>
    </div>

    <ul class="dias">
      @for (linha of linhas(); track linha.dia) {
        <li class="linha" [class.fechado]="!linha.aberto">
          <span class="dia">{{ linha.nome }}</span>
          <app-toggle
            class="status"
            [ligado]="linha.aberto"
            rotuloLigado="Aberto"
            rotuloDesligado="Fechado"
            [rotuloAcessivel]="linha.nome + ' aberto'"
            (alterado)="alternar(linha.dia, $event)"
          />
          <label class="campo abre">
            <span class="rotulo-campo">Abre</span>
            <input
              type="time"
              [attr.aria-label]="linha.nome + ': abre às'"
              [value]="linha.abreAs"
              [disabled]="!linha.aberto"
              (change)="mudarHora(linha.dia, 'abreAs', $event)"
            />
          </label>
          <label class="campo fecha">
            <span class="rotulo-campo">Fecha</span>
            <input
              type="time"
              [attr.aria-label]="linha.nome + ': fecha às'"
              [value]="linha.fechaAs"
              [disabled]="!linha.aberto"
              (change)="mudarHora(linha.dia, 'fechaAs', $event)"
            />
          </label>
        </li>
      }
    </ul>

    <footer class="rodape">
      @if (mudou()) {
        <span class="pendente" role="status"><span class="ponto" aria-hidden="true"></span>Alterações não salvas</span>
      }
      <button type="button" class="botao-principal" [disabled]="!mudou() || salvando()" (click)="salvar.emit(rascunho())">
        @if (salvando()) {
          <span class="girando" aria-hidden="true"></span> Salvando...
        } @else {
          Salvar
        }
      </button>
    </footer>
    </div>
    }
  `,
  styles: `
    /* As quebras seguem a largura do card (não da tela), por isso container query. */
    :host { display: block; container-type: inline-size; }

    .cabecalho { padding: 20px 24px; }
    .alternar {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 16px;
      width: 100%;
      min-width: 0;
      margin: 0;
      padding: 0;
      border: none;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .alternar:focus-visible { outline: none; border-radius: 8px; box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.2); }
    .alternar .textos-cabecalho { flex: 1; min-width: 0; }
    .seta {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      color: #8a8178;
      font-size: 18px;
      transition: transform 0.2s ease, background-color 0.15s ease, color 0.15s ease;
    }
    .alternar:hover .seta { background: var(--creme, #f6f1ea); color: var(--vinho, #5c1616); }
    .aberta .seta { transform: rotate(180deg); }

    h2 { margin: 0; font-size: 18px; font-weight: 600; line-height: 1.3; color: #2a2a2a; }
    .meta { margin: 4px 0 0; font-size: 13px; color: #8a8178; }

    /* Telas largas: os 7 dias lado a lado, cada um numa coluna. */
    .colunas { display: none; }
    .dias {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      margin: 0;
      padding: 0;
      border-top: 1px solid #f0e9df;
      list-style: none;
    }
    .linha {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      padding: 16px;
      border-left: 1px solid #f0e9df;
      transition: background-color 0.2s ease;
    }
    .linha:first-child { border-left: none; }
    /* Dia aberto: filete vinho em cima; fechado: tudo mais apagado. */
    .linha::before {
      content: '';
      position: absolute;
      top: 0;
      left: 16px;
      right: 16px;
      height: 3px;
      border-radius: 0 0 3px 3px;
      background: var(--vinho, #5c1616);
      transition: opacity 0.2s ease;
    }
    .linha.fechado { background: #fcfaf7; }
    .linha.fechado::before { opacity: 0; }
    .dia { font-size: 15px; font-weight: 600; color: #2a2a2a; }
    .linha.fechado .dia { font-weight: 500; color: #9a9088; }

    .status { --toggle-largura: 40px; --toggle-altura: 22px; flex-direction: row; gap: 8px; align-self: flex-start; }

    .campo { display: block; min-width: 0; }
    .rotulo-campo { display: block; margin-bottom: 4px; font-size: 12px; color: #8a8178; }
    input {
      box-sizing: border-box;
      width: 100%;
      height: 40px;
      padding: 0 10px;
      border: 1px solid #e0d8cb;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
      color: #2a2a2a;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    input:hover:not(:disabled) { border-color: #cbbfae; }
    input:focus-visible {
      outline: none;
      border-color: var(--vinho, #5c1616);
      box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.12);
    }
    input:disabled { border-color: #ece5dc; background: #f6f2ec; color: #b3a99e; cursor: not-allowed; }

    /* Card médio: uma linha por dia, colunas dia | status | abre | fecha. */
    @container (max-width: 919px) {
      .colunas,
      .linha {
        display: grid;
        grid-template-columns: minmax(96px, 160px) 136px 120px 120px;
        justify-content: start;
        align-items: center;
        gap: 16px;
        padding: 0 24px;
      }
      .colunas {
        padding-block: 8px;
        border-top: 1px solid #f0e9df;
        background: #faf7f3;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: #8a8178;
      }
      .dias { display: block; }
      .linha { min-height: 60px; border-left: none; border-top: 1px solid #f0e9df; }
      .linha::before { top: 12px; bottom: 12px; left: 0; right: auto; width: 3px; height: auto; border-radius: 0 3px 3px 0; }
      .rotulo-campo { display: none; }
    }

    .rodape {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 16px;
      padding: 16px 24px;
      border-top: 1px solid #f0e9df;
    }
    .pendente { display: inline-flex; align-items: center; gap: 8px; margin-right: auto; font-size: 13px; color: #8a6d3b; }
    .ponto { width: 8px; height: 8px; border-radius: 50%; background: #d39b3a; }

    .botao-principal {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 96px;
      height: 40px;
      padding: 0 16px;
      border: none;
      border-radius: 10px;
      background: var(--vinho, #5c1616);
      color: #fff;
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition: background-color 0.15s ease, opacity 0.15s ease;
    }
    .botao-principal:hover:not(:disabled) { background: #4a1111; }
    .botao-principal:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.25); }
    .botao-principal:disabled { opacity: 0.45; cursor: not-allowed; }
    .girando {
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255, 255, 255, 0.4);
      border-top-color: #fff;
      border-radius: 50%;
      animation: girar 0.7s linear infinite;
    }
    @keyframes girar { to { transform: rotate(360deg); } }

    /* Celular: dia e status em cima, abre e fecha embaixo, com rótulo em cada campo. */
    @container (max-width: 520px) {
      .cabecalho { padding: 16px; }
      .colunas { display: none; }
      .linha {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        grid-template-areas: 'dia status' 'abre fecha';
        justify-content: stretch;
        gap: 12px;
        padding: 14px 16px;
      }
      .dia { grid-area: dia; }
      .status { grid-area: status; justify-self: end; }
      .abre { grid-area: abre; }
      .fecha { grid-area: fecha; }
      .rotulo-campo { display: block; }
      input { height: 44px; }
      .linha.fechado .campo { display: none; }
      .linha.fechado { grid-template-areas: 'dia status'; }
      .rodape { flex-wrap: wrap; padding: 16px; }
      .pendente { width: 100%; margin-right: 0; }
      .botao-principal { width: 100%; height: 44px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HorarioSemanaComponent {
  /** Só os dias em que abre. */
  readonly horarios = input<HorarioDia[]>([]);
  readonly salvando = input(false);
  readonly salvar = output<HorarioDia[]>();

  /** Começa recolhida; abre ao clicar no cabeçalho. */
  protected readonly aberta = signal(false);

  /** Edição local; volta a ser igual ao salvo sempre que o servidor responde. */
  protected readonly rascunho = linkedSignal(() => this.horarios());
  protected readonly mudou = computed(() => JSON.stringify(this.rascunho()) !== JSON.stringify(this.horarios()));

  protected readonly linhas = computed(() =>
    DIAS_DA_SEMANA.map(({ dia, nome }) => {
      const salvo = this.rascunho().find((horario) => horario.dia === dia);
      return { dia, nome, aberto: !!salvo, abreAs: salvo?.abreAs ?? ABRE_PADRAO, fechaAs: salvo?.fechaAs ?? FECHA_PADRAO };
    }),
  );

  protected alternar(dia: number, aberto: boolean): void {
    // Ao abrir um dia, copia o horário do dia aberto mais próximo antes dele (ou o padrão).
    const atuais = this.rascunho();
    const anterior = [...atuais].sort((a, b) => b.dia - a.dia).find((horario) => horario.dia < dia) ?? atuais[0];
    const novos = atuais.filter((horario) => horario.dia !== dia);
    if (aberto) {
      novos.push({ dia, abreAs: anterior?.abreAs ?? ABRE_PADRAO, fechaAs: anterior?.fechaAs ?? FECHA_PADRAO });
    }
    this.rascunho.set(novos.sort((a, b) => a.dia - b.dia));
  }

  protected mudarHora(dia: number, campo: 'abreAs' | 'fechaAs', evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (!valor) {
      return;
    }
    this.rascunho.set(this.rascunho().map((horario) => (horario.dia === dia ? { ...horario, [campo]: valor } : horario)));
  }
}
