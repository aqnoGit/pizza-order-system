import { API } from '../../../core/config/caminhos';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Produto } from './produto';

@Injectable({ providedIn: 'root' })
export class ProdutoService {
  private readonly http = inject(HttpClient);

  listarDisponiveis(): Observable<Produto[]> {
    return this.http.get<Produto[]>(API.produtos.base);
  }
}
