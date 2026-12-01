import { API } from '../../../core/config/caminhos';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PedidoPronto } from '../../../core/notificacoes/pedidos-prontos.service';
import { ItemPedidoRequest } from './produto';

@Injectable({ providedIn: 'root' })
export class PedidoService {
  private readonly http = inject(HttpClient);

  /** O garçom marca o pedido como entregue; ele sai da lista de prontos. */
  marcarEntregue(pedidoId: string): Observable<unknown> {
    return this.http.patch(API.pedidos.entregue(pedidoId), {});
  }

  /** Pedidos prontos que ainda não foram entregues, do mais recente para o mais antigo. */
  listarProntos(): Observable<PedidoPronto[]> {
    return this.http.get<PedidoPronto[]>(API.pedidos.prontos);
  }

  criar(comandaId: string, itens: ItemPedidoRequest[]): Observable<unknown> {
    return this.http.post(API.comandas.pedidos(comandaId), { itens });
  }
}
