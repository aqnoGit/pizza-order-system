import { API } from '../../../core/config/caminhos';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

export type CategoriaProduto =
  | 'Pizza salgada'
  | 'Pizza doce'
  | 'Calzone'
  | 'Bebidas'
  | 'Bordas Recheadas'
  | 'Outros';

/** Pizzas têm preço por tamanho (média e grande). Os demais produtos têm um preço só. */
export interface PrecosPizza {
  media: number | null;
  grande: number | null;
}

export interface Canais {
  salao: boolean;
  online: boolean;
}

export interface Produto {
  id: string;
  nome: string;
  descricao: string;
  categoria: CategoriaProduto;
  precosPizza: PrecosPizza;
  precoUnitario: number | null;
  canais: Canais;
  imagemUrl: string | null;
  disponivel: boolean;
  /** Aparece no cardápio de pontos do delivery. */
  cardapioDePontos?: boolean;
  /** Controle de estoque existe só para bebidas. Ainda não é salvo no servidor. */
  estoque?: number | null;
  /** Quando foi cadastrado (ISO); nulo nos produtos de antes desse controle. */
  criadoEm?: string | null;
}

export type DadosProduto = Omit<Produto, 'id'>;

interface ProdutoApi {
  id: string;
  nome: string;
  descricao: string | null;
  preco: number | null;
  precoMedia: number | null;
  precoGrande: number | null;
  categoria: CategoriaProduto;
  disponivel: boolean;
  criadoEm?: string | null;
  cardapioDePontos?: boolean;
}

interface ProdutoRequisicao {
  nome: string;
  descricao: string | null;
  categoria: CategoriaProduto;
  preco: number | null;
  precoMedia: number | null;
  precoGrande: number | null;
  disponivel: boolean;
  cardapioDePontos: boolean;
}

const CANAIS_PADRAO: Canais = { salao: true, online: true };

export function ehPizza(categoria: CategoriaProduto): boolean {
  return categoria === 'Pizza salgada' || categoria === 'Pizza doce';
}

function paraProduto(api: ProdutoApi): Produto {
  return {
    id: api.id,
    nome: api.nome,
    descricao: api.descricao ?? '',
    categoria: api.categoria,
    precosPizza: { media: api.precoMedia, grande: api.precoGrande },
    precoUnitario: api.preco,
    canais: CANAIS_PADRAO,
    imagemUrl: null,
    disponivel: api.disponivel,
    cardapioDePontos: api.cardapioDePontos ?? false,
    estoque: null,
    criadoEm: api.criadoEm ?? null,
  };
}

function paraRequisicao(dados: DadosProduto): ProdutoRequisicao {
  const pizza = ehPizza(dados.categoria);
  return {
    nome: dados.nome,
    descricao: dados.descricao || null,
    categoria: dados.categoria,
    preco: pizza ? null : dados.precoUnitario,
    precoMedia: pizza ? dados.precosPizza.media : null,
    precoGrande: pizza ? dados.precosPizza.grande : null,
    disponivel: dados.disponivel,
    cardapioDePontos: dados.cardapioDePontos ?? false,
  };
}

@Injectable({ providedIn: 'root' })
export class CardapioService {
  private readonly http = inject(HttpClient);

  readonly produtos = signal<Produto[]>([]);
  readonly carregando = signal(true);

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.http.get<ProdutoApi[]>(API.produtos.base).subscribe({
      next: (lista) => {
        this.produtos.set(lista.map(paraProduto));
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  alternarDisponivel(id: string): Observable<void> {
    const atual = this.produtos().find((p) => p.id === id);
    const disponivel = !atual?.disponivel;
    return this.http.patch<ProdutoApi>(API.produtos.disponibilidade(id), { disponivel }).pipe(
      tap((api) => this.substituir(paraProduto(api))),
      map(() => undefined),
    );
  }

  salvar(id: string | null, dados: DadosProduto): Observable<void> {
    const corpo = paraRequisicao(dados);
    const requisicao = id
      ? this.http.put<ProdutoApi>(API.produtos.produto(id), corpo)
      : this.http.post<ProdutoApi>(API.produtos.base, corpo);
    return requisicao.pipe(
      tap((api) => {
        const produto = paraProduto(api);
        if (id) {
          this.substituir(produto);
        } else {
          this.produtos.update((lista) => [...lista, produto]);
        }
      }),
      map(() => undefined),
    );
  }

  private substituir(produto: Produto): void {
    this.produtos.update((lista) => lista.map((p) => (p.id === produto.id ? { ...p, ...produto } : p)));
  }
}
