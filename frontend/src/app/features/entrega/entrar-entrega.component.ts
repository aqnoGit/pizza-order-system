import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EntregaService } from './entrega.service';

/** Entrar ou criar conta: o telefone recebe um código de 6 dígitos, que é digitado nesta tela. */
@Component({
  selector: 'app-entrar-entrega',
  template: `
    <section class="cartao">
        <h1>{{ criando() ? 'Criar conta' : 'Entrar' }}</h1>
        <p class="subtitulo">
          {{ criando() ? 'Cadastre seu telefone para acompanhar seus pedidos.' : 'Informe seu telefone para continuar.' }}
        </p>

        <div class="alternar" role="tablist">
          <button type="button" role="tab" [class.ativa]="!criando()" (click)="trocar(false)">Já tenho conta</button>
          <button type="button" role="tab" [class.ativa]="criando()" (click)="trocar(true)">Criar conta</button>
        </div>

        <form (submit)="enviarTelefone($event)" novalidate>
          @if (criando()) {
            <label>
              <span>Nome</span>
              <input type="text" autocomplete="name" [value]="nome()" (input)="nome.set(valor($event))" />
            </label>
          }
          <label>
            <span>Telefone</span>
            <input type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 99999-9999" [value]="telefone()" (input)="telefone.set(mascaraTelefone(valor($event)))" />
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
      background: var(--cor-marca, #a13337);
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
      border-color: var(--cor-marca, #a13337);
    }
    .erro {
      margin: 0;
      color: var(--cor-marca, #a13337);
      font-weight: 600;
    }
    .botao {
      height: 48px;
      border: none;
      border-radius: 10px;
      background: var(--cor-marca, #a13337);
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
  private readonly servico = inject(EntregaService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  protected readonly criando = signal(false);
  protected readonly nome = signal('');
  protected readonly telefone = signal('');
  protected readonly erro = signal<string | null>(null);
  protected readonly enviando = signal(false);

  /** Formata o telefone enquanto digita: (11) 99999-9999 ou (11) 9999-9999. */
  protected mascaraTelefone(valor: string): string {
    const digitos = valor.replace(/\D/g, '').slice(0, 11);
    if (digitos.length <= 2) {
      return digitos;
    }
    if (digitos.length <= 6) {
      return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    }
    if (digitos.length <= 10) {
      return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
    }
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected trocar(criando: boolean): void {
    this.criando.set(criando);
    this.erro.set(null);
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
    this.enviando.set(true);
    const acao = this.criando() ? this.servico.cadastrar(this.nome(), digitos) : this.servico.entrar(digitos);
    acao.subscribe({
      next: () => {
        const retorno = this.rota.snapshot.queryParamMap.get('retorno');
        this.router.navigateByUrl(retorno && retorno.startsWith('/entrega') ? retorno : '/entrega/finalizar');
      },
      error: (erro: HttpErrorResponse) => {
        this.enviando.set(false);
        this.erro.set(erro.status === 400 ? 'Confira os dados informados.' : 'Não foi possível entrar agora. Tente de novo.');
      },
    });
  }

}
