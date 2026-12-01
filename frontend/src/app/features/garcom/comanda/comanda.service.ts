import { API } from '../../../core/config/caminhos';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Comanda, ComandaDetalhes } from './comanda';

export type FormaPagamento = 'PIX' | 'CARTAO' | 'DINHEIRO' | 'EM_ABERTO';

@Injectable({ providedIn: 'root' })
export class ComandaService {
  private readonly http = inject(HttpClient);

  criar(mesaId: string): Observable<Comanda> {
    return this.http.post<Comanda>(API.comandas.base, { mesaId });
  }

  buscarAbertaDaMesa(mesaId: string): Observable<Comanda> {
    return this.http.get<Comanda>(API.comandas.aberta, { params: new HttpParams().set('mesaId', mesaId) });
  }

  buscarPorId(id: string): Observable<ComandaDetalhes> {
    return this.http.get<ComandaDetalhes>(API.comandas.comanda(id));
  }

  fechar(id: string, observacao: string, formaPagamento: FormaPagamento): Observable<Comanda> {
    return this.http.patch<Comanda>(API.comandas.fechar(id), { observacao, formaPagamento });
  }
}
