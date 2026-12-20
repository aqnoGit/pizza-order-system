import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API } from '../../../core/config/caminhos';
import { Promocao } from '../../../shared/promocoes/promocao';

export interface DadosPromocao {
  nome: string;
  descricao: string | null;
  preco: number;
  /** produtoId para um sabor certo; categoria para "à escolha do cliente". */
  itens: { produtoId: string | null; categoria: string | null; tamanho: 'MEDIA' | 'GRANDE' | null; quantidade: number }[];
}

@Injectable({ providedIn: 'root' })
export class PromocoesService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Promocao[]> {
    return this.http.get<Promocao[]>(API.promocoes.base);
  }

  salvar(id: string | null, dados: DadosPromocao): Observable<Promocao> {
    return id
      ? this.http.put<Promocao>(API.promocoes.promocao(id), dados)
      : this.http.post<Promocao>(API.promocoes.base, dados);
  }

  alterarAtiva(id: string, ativa: boolean): Observable<Promocao> {
    return this.http.patch<Promocao>(API.promocoes.ativa(id), { ativa });
  }

  excluir(id: string): Observable<void> {
    return this.http.delete<void>(API.promocoes.promocao(id));
  }
}
