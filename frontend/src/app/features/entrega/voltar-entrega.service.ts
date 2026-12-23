import { Injectable, signal } from '@angular/core';

/** Deixa a tela aberta decidir o que a seta do cabeçalho faz (ex.: voltar uma etapa da sacola). */
@Injectable({ providedIn: 'root' })
export class VoltarEntregaService {
  /** null: a seta segue o destino normal da rota. */
  readonly acao = signal<(() => void) | null>(null);
}
