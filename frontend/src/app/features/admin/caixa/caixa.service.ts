import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';

export type FormaPagamento = 'PIX' | 'CARTAO' | 'DINHEIRO' | 'EM_ABERTO';

export interface EntradaPorForma {
  formaPagamento: FormaPagamento;
  valor: number;
}

export interface SaidaCaixa {
  id: string;
  valor: number;
  motivo: string;
  registradaEm: string;
}

export interface ResumoCaixa {
  id: string;
  status: 'ABERTO' | 'FECHADO';
  responsavel: string;
  abertoEm: string;
  fechadoEm: string | null;
  fundoAbertura: number;
  entradasPorForma: EntradaPorForma[];
  totalEntradas: number;
  saidas: SaidaCaixa[];
  totalSaidas: number;
  esperadoEmCaixa: number;
  valorContado: number | null;
  observacao: string | null;
}

@Injectable({ providedIn: 'root' })
export class CaixaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/caixa`;

  atual(): Observable<ResumoCaixa | null> {
    return this.http.get<ResumoCaixa>(`${this.url}/atual`).pipe(
      catchError((erro: HttpErrorResponse) => (erro.status === 404 ? of(null) : throwError(() => erro))),
    );
  }

  abrir(fundoAbertura: number): Observable<ResumoCaixa> {
    return this.http.post<ResumoCaixa>(`${this.url}/abertura`, { fundoAbertura });
  }

  registrarSaida(valor: number, motivo: string): Observable<ResumoCaixa> {
    return this.http.post<ResumoCaixa>(`${this.url}/saidas`, { valor, motivo });
  }

  fechar(valorContado: number, observacao: string | null): Observable<ResumoCaixa> {
    return this.http.post<ResumoCaixa>(`${this.url}/fechamento`, { valorContado, observacao });
  }

  historico(): Observable<ResumoCaixa[]> {
    return this.http.get<ResumoCaixa[]>(`${this.url}/historico`);
  }
}
