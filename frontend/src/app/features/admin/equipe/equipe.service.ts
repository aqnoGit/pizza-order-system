import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';

export type PerfilIntegrante = 'Administrador' | 'Garçom' | 'Cozinha';

export interface Integrante {
  id: string;
  nome: string;
  usuario: string;
  perfil: PerfilIntegrante;
  ativo: boolean;
}

/** A senha é enviada no cadastro, mas não fica guardada na lista. */
export type DadosIntegrante = Omit<Integrante, 'id' | 'usuario'> & { usuario: string; senha: string };

type PerfilApi = 'ADMIN' | 'GARCOM' | 'COZINHA';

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
};

const PERFIL_DA_API: Record<PerfilApi, PerfilIntegrante> = {
  ADMIN: 'Administrador',
  GARCOM: 'Garçom',
  COZINHA: 'Cozinha',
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
  private readonly url = `${environment.apiUrl}/equipe`;

  readonly integrantes = signal<Integrante[]>([]);
  readonly carregando = signal(true);

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.http.get<IntegranteApi[]>(this.url).subscribe({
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
      .patch<IntegranteApi>(`${this.url}/${id}/ativo`, { ativo: !atual?.ativo })
      .pipe(
        tap((api) => this.substituir(paraIntegrante(api))),
        map(() => undefined),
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
      ? this.http.put<IntegranteApi>(`${this.url}/${id}`, corpo)
      : this.http.post<IntegranteApi>(this.url, corpo);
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
