import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { DadosPizzaria, DadosPizzariaService } from '../../../core/pizzaria/dados-pizzaria.service';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { formatarTelefone } from '../../../shared/util/texto';

/** Endereço e WhatsApp da pizzaria: aparecem no app do delivery e nas mensagens. O nome não muda por aqui. */
const ESTADOS = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'];

@Component({
  selector: 'app-dados-pizzaria',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideChevronDown })],
  template: `
    <header class="cabecalho" [class.aberta]="aberta()">
      <button type="button" class="alternar" [attr.aria-expanded]="aberta()" aria-controls="conteudo-dados" (click)="aberta.set(!aberta())">
        <span class="textos-cabecalho"><h2>Dados gerais</h2></span>
        <ng-icon class="seta" name="lucideChevronDown" aria-hidden="true" />
      </button>
    </header>

    @if (aberta()) {
      <form id="conteudo-dados" (submit)="$event.preventDefault(); salvar()">
        <div class="campos">
          <label class="campo rua">
            <span>Rua</span>
            <input maxlength="120" [value]="rascunho().rua" (input)="mudar('rua', texto($event))" />
          </label>
          <label class="campo numero">
            <span>Número</span>
            <input maxlength="10" [value]="rascunho().numero" (input)="mudar('numero', texto($event))" />
          </label>
          <label class="campo bairro">
            <span>Bairro</span>
            <input maxlength="60" [value]="rascunho().bairro" (input)="mudar('bairro', texto($event))" />
          </label>
          <label class="campo cidade">
            <span>Cidade</span>
            <input maxlength="60" [value]="rascunho().cidade" (input)="mudar('cidade', texto($event))" />
          </label>
          <label class="campo estado">
            <span>Estado</span>
            <select [value]="rascunho().estado" (change)="mudar('estado', texto($event))">
              <option value="" [selected]="rascunho().estado === ''"></option>
              @for (uf of estados; track uf) {
                <option [value]="uf" [selected]="uf === rascunho().estado">{{ uf }}</option>
              }
            </select>
          </label>
          <label class="campo whatsapp">
            <span>WhatsApp</span>
            <input
              type="tel"
              inputmode="numeric"
              placeholder="(74) 99999-9999"
              [value]="telefone()"
              (input)="digitarTelefone($event)"
            />
          </label>
        </div>

        <footer class="rodape">
          @if (mudou()) {
            <span class="pendente" role="status"><span class="ponto" aria-hidden="true"></span>Alterações não salvas</span>
          }
          <button type="submit" class="botao-principal" [disabled]="!mudou() || !valido() || salvando()">
            @if (salvando()) {
              <span class="girando" aria-hidden="true"></span> Salvando...
            } @else {
              Salvar
            }
          </button>
        </footer>
      </form>
    }
  `,
  styles: `
    :host { display: block; container-type: inline-size; }

    .cabecalho { padding: 20px 24px; }
    .cabecalho.aberta { border-bottom: 1px solid #f0e9df; }
    h2 { margin: 0; font-size: 18px; font-weight: 600; line-height: 1.3; color: #2a2a2a; }
    .alternar {
      display: flex; flex: 1; align-items: center; gap: 16px; width: 100%; min-width: 0; margin: 0; padding: 0;
      border: none; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer;
    }
    .alternar:focus-visible { outline: none; border-radius: 8px; box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.2); }
    .textos-cabecalho { flex: 1; min-width: 0; }
    .seta {
      display: inline-flex; flex: none; align-items: center; justify-content: center; width: 32px; height: 32px;
      border-radius: 50%; color: #8a8178; font-size: 18px;
      transition: transform 0.2s ease, background-color 0.15s ease, color 0.15s ease;
    }
    .alternar:hover .seta { background: var(--creme, #f6f1ea); color: var(--vinho, #5c1616); }
    .aberta .seta { transform: rotate(180deg); }

    /* Duas linhas: rua, número, bairro / cidade, estado, WhatsApp. */
    .campos { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 16px; padding: 20px 24px; }
    .campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; font-size: 13px; color: #8a8178; }
    .rua { grid-column: span 6; }
    .numero { grid-column: span 2; }
    .bairro { grid-column: span 4; }
    .cidade { grid-column: span 5; }
    .estado { grid-column: span 2; }
    .whatsapp { grid-column: span 5; }
    input, select {
      box-sizing: border-box; width: 100%; height: 40px; padding: 0 12px; border: 1px solid #e0d8cb; border-radius: 10px;
      background: #fff; font: inherit; font-size: 15px; color: #2a2a2a;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    select { cursor: pointer; }
    input:hover, select:hover { border-color: #cbbfae; }
    input:focus-visible, select:focus-visible { outline: none; border-color: var(--vinho, #5c1616); box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.12); }

    .rodape { display: flex; align-items: center; justify-content: flex-end; gap: 16px; padding: 16px 24px; border-top: 1px solid #f0e9df; }
    .pendente { display: inline-flex; align-items: center; gap: 8px; margin-right: auto; font-size: 13px; color: #8a6d3b; }
    .ponto { width: 8px; height: 8px; border-radius: 50%; background: #d39b3a; }
    .botao-principal {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-width: 96px; height: 40px; padding: 0 16px;
      border: none; border-radius: 10px; background: var(--vinho, #5c1616); color: #fff; font: inherit; font-size: 14px;
      font-weight: 600; white-space: nowrap; cursor: pointer; transition: background-color 0.15s ease, opacity 0.15s ease;
    }
    .botao-principal:hover:not(:disabled) { background: #4a1111; }
    .botao-principal:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(92, 22, 22, 0.25); }
    .botao-principal:disabled { opacity: 0.45; cursor: not-allowed; }
    .girando {
      width: 14px; height: 14px; border: 2px solid rgba(255, 255, 255, 0.4); border-top-color: #fff; border-radius: 50%;
      animation: girar 0.7s linear infinite;
    }
    @keyframes girar { to { transform: rotate(360deg); } }

    @container (max-width: 919px) {
      .rua { grid-column: span 9; }
      .numero { grid-column: span 3; }
      .bairro, .cidade { grid-column: span 6; }
      .estado { grid-column: span 3; }
      .whatsapp { grid-column: span 9; }
    }
    @container (max-width: 520px) {
      .cabecalho { padding: 16px; }
      .campos { padding: 16px; }
      .rua, .bairro, .cidade, .whatsapp { grid-column: 1 / -1; }
      .numero, .estado { grid-column: span 6; }
      input, select { height: 44px; }
      .rodape { flex-wrap: wrap; padding: 16px; }
      .pendente { width: 100%; margin-right: 0; }
      .botao-principal { width: 100%; height: 44px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DadosPizzariaComponent {
  private readonly servico = inject(DadosPizzariaService);
  private readonly snackbar = inject(SnackbarService);

  /** Começa recolhida; abre ao clicar no cabeçalho. */
  protected readonly aberta = signal(false);
  protected readonly salvando = signal(false);
  /** Edição local; volta a ser igual ao salvo sempre que o servidor responde. */
  protected readonly rascunho = linkedSignal(() => this.servico.dados());

  protected readonly telefone = computed(() => formatarTelefone(this.rascunho().whatsapp.replace(/^55/, '')));
  protected readonly mudou = computed(() => JSON.stringify(this.rascunho()) !== JSON.stringify(this.servico.dados()));
  /** Nada é obrigatório; o WhatsApp, se preenchido, precisa estar completo. */
  protected readonly valido = computed(() => {
    const whatsapp = this.rascunho().whatsapp;
    return whatsapp === '' || /^55\d{10,11}$/.test(whatsapp);
  });

  constructor() {
    this.servico.carregar();
  }

  protected texto(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected readonly estados = ESTADOS;

  protected mudar(campo: 'rua' | 'numero' | 'bairro' | 'cidade' | 'estado', valor: string): void {
    this.rascunho.update((dados) => ({ ...dados, [campo]: valor }));
  }

  /** Guarda só dígitos com o 55 na frente; mostra "(74) 99999-9999". */
  protected digitarTelefone(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const digitos = campo.value.replace(/\D/g, '').slice(0, 11);
    campo.value = formatarTelefone(digitos);
    this.rascunho.update((dados) => ({ ...dados, whatsapp: digitos ? `55${digitos}` : '' }));
  }

  protected salvar(): void {
    if (!this.mudou() || !this.valido()) {
      return;
    }
    const atual = this.rascunho();
    const dados: DadosPizzaria = {
      ...atual,
      rua: atual.rua.trim(),
      numero: atual.numero.trim(),
      bairro: atual.bairro.trim(),
      cidade: atual.cidade.trim(),
    };
    this.salvando.set(true);
    this.servico.alterar(dados).subscribe({
      next: () => {
        this.salvando.set(false);
        this.snackbar.mostrar('Dados salvos.');
      },
      error: () => {
        this.salvando.set(false);
        this.snackbar.mostrar('Não foi possível salvar os dados. Confira os campos e tente de novo.');
      },
    });
  }
}
