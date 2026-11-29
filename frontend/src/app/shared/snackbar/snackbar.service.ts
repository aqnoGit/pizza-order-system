import { Injectable, signal } from '@angular/core';

export const DURACAO_SNACKBAR_MS = 5000;

@Injectable({ providedIn: 'root' })
export class SnackbarService {
  private readonly mensagemAtual = signal<string | null>(null);
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  readonly mensagem = this.mensagemAtual.asReadonly();

  mostrar(mensagem: string): void {
    this.limparTemporizador();
    this.mensagemAtual.set(mensagem);
    this.temporizador = setTimeout(() => this.fechar(), DURACAO_SNACKBAR_MS);
  }

  fechar(): void {
    this.limparTemporizador();
    this.mensagemAtual.set(null);
  }

  private limparTemporizador(): void {
    if (this.temporizador !== null) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
  }
}
