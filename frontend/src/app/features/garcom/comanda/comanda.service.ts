import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Comanda, ComandaDetalhes } from './comanda';

export type FormaPagamento = 'PIX' | 'CARTAO' | 'DINHEIRO' | 'EM_ABERTO';

@Injectable({ providedIn: 'root' })
export class ComandaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/comandas`;

  criar(mesaId: string): Observable<Comanda> {
    return this.http.post<Comanda>(this.url, { mesaId });
  }

  buscarAbertaDaMesa(mesaId: string): Observable<Comanda> {
    return this.http.get<Comanda>(`${this.url}/aberta`, { params: new HttpParams().set('mesaId', mesaId) });
  }

  buscarPorId(id: string): Observable<ComandaDetalhes> {
    return this.http.get<ComandaDetalhes>(`${this.url}/${id}`);
  }

  fechar(id: string, observacao: string, formaPagamento: FormaPagamento): Observable<Comanda> {
    return this.http.patch<Comanda>(`${this.url}/${id}/fechar`, { observacao, formaPagamento });
  }
}
