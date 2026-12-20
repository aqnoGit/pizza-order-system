import { API } from '../../../core/config/caminhos';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

export type PerfilIntegrante = 'Administrador' | 'Garçom' | 'Cozinha' | 'Delivery';

export interface Integrante {
  id: string;
  nome: string;
  usuario: string;
  perfil: PerfilIntegrante;
  ativo: boolean;
}

/** A senha é enviada no cadastro, mas não fica guardada na lista. */
export type DadosIntegrante = Omit<Integrante, 'id' | 'usuario'> & { usuario: string; senha: string };

type PerfilApi = 'ADMIN' | 'GARCOM' | 'COZINHA' | 'DELIVERY';

interface IntegranteApi {
  id: string;
  nome: string;
  usuario: string;
  perfil: PerfilApi;
  ativo: boolean;
}

interface IntegranteRequisicao {
  nome: string;
  usuario: string;
  senha: string | null;
  perfil: PerfilApi;
}

const PERFIL_PARA_API: Record<PerfilIntegrante, PerfilApi> = {
  Administrador: 'ADMIN',
  Garçom: 'GARCOM',
  Cozinha: 'COZINHA',
  Delivery: 'DELIVERY',
};

const PERFIL_DA_API: Record<PerfilApi, PerfilIntegrante> = {
  ADMIN: 'Administrador',
  GARCOM: 'Garçom',
  COZINHA: 'Cozinha',
  DELIVERY: 'Delivery',
};

function paraIntegrante(api: IntegranteApi): Integrante {
  return {
    id: api.id,
    nome: api.nome,
    usuario: api.usuario,
    perfil: PERFIL_DA_API[api.perfil],
    ativo: api.ativo,
  };
}

@Injectable({ providedIn: 'root' })
export class EquipeService {
  private readonly http = inject(HttpClient);

  readonly integrantes = signal<Integrante[]>([]);
  readonly carregando = signal(true);

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.http.get<IntegranteApi[]>(API.equipe.base).subscribe({
      next: (lista) => {
        this.integrantes.set(lista.map(paraIntegrante));
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  alternarAtivo(id: string): Observable<void> {
    const atual = this.integrantes().find((i) => i.id === id);
    return this.http
      .patch<IntegranteApi>(API.equipe.ativo(id), { ativo: !atual?.ativo })
      .pipe(
        tap((api) => this.substituir(paraIntegrante(api))),
        map(() => undefined),
      );
  }

  excluir(id: string): Observable<void> {
    return this.http.delete<void>(API.equipe.integrante(id)).pipe(
      tap(() => this.integrantes.update((lista) => lista.filter((integrante) => integrante.id !== id))),
    );
  }

  salvar(id: string | null, dados: DadosIntegrante): Observable<void> {
    const corpo: IntegranteRequisicao = {
      nome: dados.nome,
      usuario: dados.usuario,
      senha: dados.senha || null,
      perfil: PERFIL_PARA_API[dados.perfil],
    };
    const requisicao = id
      ? this.http.put<IntegranteApi>(API.equipe.integrante(id), corpo)
      : this.http.post<IntegranteApi>(API.equipe.base, corpo);
    return requisicao.pipe(
      tap((api) => {
        const integrante = paraIntegrante(api);
        if (id) {
          this.substituir(integrante);
        } else {
          this.integrantes.update((lista) => [...lista, integrante]);
        }
      }),
      map(() => undefined),
    );
  }

  private substituir(integrante: Integrante): void {
    this.integrantes.update((lista) => lista.map((i) => (i.id === integrante.id ? integrante : i)));
  }
}
