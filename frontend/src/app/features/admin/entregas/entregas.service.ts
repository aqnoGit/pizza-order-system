import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API } from '../../../core/config/caminhos';

export type FormaPagamento = 'PIX' | 'CARTAO' | 'DINHEIRO';

export interface ItemEntrega {
  descricao: string;
  observacao: string | null;
}

/** Pedido pronto para sair, como o servidor devolve em GET /entregas. */
export interface EntregaParaSair {
  id: string;
  cliente: string | null;
  telefone: string | null;
  endereco: string | null;
  pagamento: FormaPagamento;
  observacao: string | null;
  pizzas: ItemEntrega[];
  outros: ItemEntrega[];
  total: number;
  retirada: boolean;
  quantidadePizzas: number;
}

/** Chamadas à API das entregas. A tela não fala com o HTTP diretamente. */
@Injectable({ providedIn: 'root' })
export class EntregasService {
  private readonly http = inject(HttpClient);

  listarParaSair(): Observable<EntregaParaSair[]> {
    return this.http.get<EntregaParaSair[]>(API.entrega.paraSair);
  }

  marcarEntregue(id: string, observacao: string): Observable<unknown> {
    return this.http.patch(API.entrega.pedidoEntregue(id), { observacao: observacao.trim() || null });
  }
}
