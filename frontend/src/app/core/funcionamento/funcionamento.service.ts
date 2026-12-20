import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API } from '../config/caminhos';
import { HorarioDia, gruposDeHorario, proximaAbertura } from '../../shared/horario/horario-atendimento';

interface Funcionamento {
  aberta: boolean;
  horarios: HorarioDia[];
}

/** Pizzaria aberta/fechada e horário de atendimento. A gestão muda; o app do cliente lê. */
@Injectable({ providedIn: 'root' })
export class FuncionamentoService {
  private readonly http = inject(HttpClient);
  private readonly atual = signal<Funcionamento | null>(null);

  /** null enquanto não carregou. */
  readonly aberta = computed(() => this.atual()?.aberta ?? null);
  /** Só os dias em que abre; null enquanto não carregou. */
  readonly horarios = computed(() => this.atual()?.horarios ?? null);
  /** ["Ter a Qui, das 18h às 23h", "Sex e Sáb, das 18h às 0h"]; vazio se a gestão ainda não configurou. */
  readonly gruposDeHorario = computed(() => gruposDeHorario(this.horarios() ?? []));

  /** "Abrimos amanhã às 18h" (calculado na hora de mostrar). */
  proximaAbertura(): string {
    return proximaAbertura(this.horarios() ?? []);
  }

  carregar(): void {
    this.http.get<Funcionamento>(API.funcionamento).subscribe({
      next: (resposta) => this.atual.set(resposta),
      error: () => undefined,
    });
  }

  alterar(aberta: boolean): Observable<Funcionamento> {
    return this.http.put<Funcionamento>(API.funcionamento, { aberta }).pipe(tap((resposta) => this.atual.set(resposta)));
  }

  definirHorarios(horarios: HorarioDia[]): Observable<Funcionamento> {
    return this.http
      .put<Funcionamento>(`${API.funcionamento}/horario`, { dias: horarios })
      .pipe(tap((resposta) => this.atual.set(resposta)));
  }
}

/** Com a pizzaria fechada, as telas de montar pedido voltam para o cardápio. */
export const lojaAbertaGuard: CanActivateFn = () =>
  inject(FuncionamentoService).aberta() === false ? inject(Router).parseUrl('/') : true;
