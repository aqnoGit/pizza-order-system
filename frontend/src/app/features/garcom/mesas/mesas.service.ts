import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Mesa } from './mesa';

@Injectable({ providedIn: 'root' })
export class MesasService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Mesa[]> {
    return this.http.get<Mesa[]>(`${environment.apiUrl}/mesas`);
  }

  alterarAtiva(id: string, ativa: boolean): Observable<Mesa> {
    return this.http.patch<Mesa>(`${environment.apiUrl}/mesas/${id}/ativa`, { ativa });
  }

  remover(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/mesas/${id}`);
  }

  criar(numero: number): Observable<Mesa> {
    return this.http.post<Mesa>(`${environment.apiUrl}/mesas`, { numero });
  }
}
