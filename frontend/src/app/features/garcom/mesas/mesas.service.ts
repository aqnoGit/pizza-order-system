import { API } from '../../../core/config/caminhos';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Mesa } from './mesa';

@Injectable({ providedIn: 'root' })
export class MesasService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Mesa[]> {
    return this.http.get<Mesa[]>(API.mesas.base);
  }

  alterarAtiva(id: string, ativa: boolean): Observable<Mesa> {
    return this.http.patch<Mesa>(API.mesas.ativa(id), { ativa });
  }

  remover(id: string): Observable<void> {
    return this.http.delete<void>(API.mesas.mesa(id));
  }

  criar(numero: number): Observable<Mesa> {
    return this.http.post<Mesa>(API.mesas.base, { numero });
  }
}
