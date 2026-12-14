import { HttpErrorResponse } from '@angular/common/http';
import { formatarTelefone } from '../../shared/util/texto';
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, inject, Injector, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EntregaService } from './entrega.service';
import { ROTAS } from '../../core/config/caminhos';

/** Entrar ou criar conta: o telefone recebe um código de 6 dígitos, que é digitado nesta tela. */
@Component({
  selector: 'app-entrar-entrega',
  template: `
    <section class="cartao">
        <h1>{{ criando() ? 'Criar conta' : 'Entrar' }}</h1>
        <!-- O aviso (ex.: telefone ainda sem conta) toma o lugar do subtítulo, sem caixa extra. -->
        <p class="subtitulo" [class.destaque]="aviso()" [attr.role]="aviso() ? 'status' : null">
          {{ aviso() ?? (criando() ? 'Cadastre seu telefone para acompanhar seus pedidos.' : 'Informe seu telefone para continuar.') }}
        </p>

        <div class="alternar" role="tablist">
          <button type="button" role="tab" [class.ativa]="!criando()" (click)="trocar(false)">Já tenho conta</button>
          <button type="button" role="tab" [class.ativa]="criando()" (click)="trocar(true)">Criar conta</button>
        </div>

        <form (submit)="enviarTelefone($event)" novalidate>
          @if (criando()) {
            <label>
              <span>Nome</span>
              <input type="text" class="campo-nome" autocomplete="name" [value]="nome()" (input)="nome.set(valor($event))" />
            </label>
          }
          <label>
            <span>Telefone</span>
            <input type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 99999-9999" [value]="telefone()" (input)="telefone.set(formatarTelefone(valor($event)))" />
          </label>

          @if (erro()) {
            <p class="erro" role="alert">{{ erro() }}</p>
          }

          <button type="submit" class="botao" [disabled]="enviando()">
            {{ enviando() ? 'Entrando...' : 'Continuar' }}
          </button>
        </form>
    </section>
  `,
  styles: `
    .cartao {
      display: grid;
      gap: 12px;
      padding: 20px;
      border-radius: 14px;
      background: #fff;
    }
    h1 {
      margin: 0;
      font-family: var(--fonte-titulo, serif);
      font-size: 28px;
      font-weight: 400;
    }
    .subtitulo {
      margin: 0;
      color: #6b6b6b;
    }
    .alternar {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      padding: 4px;
      border-radius: 10px;
      background: #f5f0e8;
    }
    .alternar button {
      height: 40px;
      border: none;
      border-radius: 8px;
      background: transparent;
      font: inherit;
      color: #6b6b6b;
      cursor: pointer;
    }
    .alternar button.ativa {
      background: var(--cor-marca, #5c1616);
      color: #fff;
    }
    form {
      display: grid;
      gap: 12px;
    }
    label {
      display: grid;
      gap: 6px;
    }
    label span {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    input {
      height: 44px;
      padding: 0 12px;
      box-sizing: border-box;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      font: inherit;
      font-size: 15px;
    }
    input:focus {
      outline: none;
      border-color: var(--cor-marca, #5c1616);
    }
    .erro {
      margin: 0;
      color: var(--cor-marca, #5c1616);
      font-weight: 600;
    }
    .subtitulo.destaque {
      color: var(--cor-marca, #5c1616);
      font-weight: 500;
    }
    .botao {
      height: 48px;
      border: none;
      border-radius: 10px;
      background: var(--cor-marca, #5c1616);
      color: #fff;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .botao:disabled {
      opacity: 0.6;
      cursor: default;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntrarEntregaComponent {
  protected readonly formatarTelefone = formatarTelefone;
  private readonly servico = inject(EntregaService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  private readonly elemento: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly criando = signal(false);
  protected readonly nome = signal('');
  protected readonly telefone = signal('');
  protected readonly erro = signal<string | null>(null);
  /** Orientação quando o telefone não tem conta (ou já tem): troca de aba sem tratar como erro. */
  protected readonly aviso = signal<string | null>(null);
  protected readonly enviando = signal(false);

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected trocar(criando: boolean): void {
    this.criando.set(criando);
    this.erro.set(null);
    this.aviso.set(null);
  }

  protected enviarTelefone(evento: Event): void {
    evento.preventDefault();
    const digitos = this.telefone().replace(/\D/g, '');
    if (this.criando() && this.nome().trim().length < 2) {
      this.erro.set('Informe seu nome.');
      return;
    }
    if (digitos.length < 10) {
      this.erro.set('Informe um telefone com DDD.');
      return;
    }
    this.erro.set(null);
    this.aviso.set(null);
    this.enviando.set(true);
    const acao = this.criando() ? this.servico.cadastrar(this.nome(), digitos) : this.servico.entrar(digitos);
    acao.subscribe({
      next: () => {
        const retorno = this.rota.snapshot.queryParamMap.get('retorno');
        this.router.navigateByUrl(retorno && retorno.startsWith('/') && !retorno.startsWith('//') ? retorno : ROTAS.entrega.finalizar);
      },
      error: (erro: HttpErrorResponse) => {
        this.enviando.set(false);
        if (!this.criando() && erro.status === 401) {
          // Telefone sem conta: leva para Criar conta com o número já preenchido.
          this.criando.set(true);
          this.aviso.set('Primeira vez por aqui? Só falta o seu nome para criar a conta.');
          afterNextRender(() => this.elemento.nativeElement.querySelector<HTMLInputElement>('.campo-nome')?.focus(), {
            injector: this.injector,
          });
          return;
        }
        if (this.criando() && erro.status === 409) {
          this.criando.set(false);
          this.aviso.set('Esse telefone já tem conta. É só tocar em Continuar para entrar.');
          return;
        }
        this.erro.set(erro.status === 400 ? 'Confira os dados informados.' : 'Não foi possível entrar agora. Tente de novo.');
      },
    });
  }

}
