import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../../core/config/caminhos';
import { FormaPagamentoEntrega, PedidoEntrega, TemposDelivery } from '../entrega/dados';

export type FormaPagamento = FormaPagamentoEntrega;

export interface ItemEntrega {
  descricao: string;
  observacao: string | null;
  bebida: boolean;
}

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
  pizzasMedias: number;
  pizzasGrandes: number;
  pago: boolean;
  trocoPara: number | null;
  observacaoPagamento: string | null;
  prontoEm: string | null;
  /** Cartão na maquininha: quem entrega precisa levar a máquina. */
  cartaoNaEntrega?: boolean;
}

export interface PagamentoPendente {
  pedido: PedidoEntrega;
  cliente: string | null;
  telefone: string | null;
  pago: boolean;
  observacaoPagamento: string | null;
}

export function descreverPizzas(medias: number, grandes: number): string[] {
  return [
    { quantidade: medias, tamanho: 'M' },
    { quantidade: grandes, tamanho: 'G' },
  ]
    .filter(({ quantidade }) => quantidade > 0)
    .map(({ quantidade, tamanho }) => `${quantidade} ${quantidade === 1 ? 'pizza' : 'pizzas'} ${tamanho}`);
}

@Injectable({ providedIn: 'root' })
export class EntregasService {
  private readonly http = inject(HttpClient);

  listarParaSair(): Observable<EntregaParaSair[]> {
    return this.http.get<EntregaParaSair[]>(API.entrega.paraSair);
  }

  buscarTempos(): Observable<TemposDelivery> {
    return this.http.get<TemposDelivery>(API.entrega.tempos);
  }

  salvarTempos(tempos: TemposDelivery): Observable<TemposDelivery> {
    return this.http.put<TemposDelivery>(API.entrega.tempos, tempos);
  }

  listarPagamentos(): Observable<PagamentoPendente[]> {
    return this.http.get<PagamentoPendente[]>(API.entrega.pagamentos);
  }

  confirmarPagamento(id: string, observacao: string): Observable<PagamentoPendente> {
    return this.http.patch<PagamentoPendente>(API.entrega.confirmarPagamento(id), { observacao: observacao.trim() || null });
  }

  cancelarPedido(id: string): Observable<unknown> {
    return this.http.patch(API.entrega.cancelar(id), {});
  }

  registrarConfirmacaoEnviada(id: string): Observable<unknown> {
    return this.http.patch(API.entrega.confirmacaoEnviada(id), {});
  }

  nomesDosProdutos(): Observable<Map<string, string>> {
    return this.http
      .get<{ id: string; nome: string }[]>(API.produtos.base)
      .pipe(map((produtos) => new Map(produtos.map((produto) => [produto.id, produto.nome]))));
  }

  marcarEntregue(id: string, observacao: string, pago: boolean): Observable<unknown> {
    return this.http.patch(API.entrega.pedidoEntregue(id), { observacao: observacao.trim() || null, pago });
  }
}
