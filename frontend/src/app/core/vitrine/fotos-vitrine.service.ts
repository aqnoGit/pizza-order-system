import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API } from '../config/caminhos';

export type LocalFoto = 'CARROSSEL' | 'ABERTURA';

export interface FotoVitrine {
  id: string;
  local: LocalFoto;
  ordem: number;
  logoLargura?: number | null;
  logoTopo?: number | null;
}

/** Tamanho (% da largura) e altura (% do topo) da logo na abertura. */
export interface AjusteLogo {
  largura: number;
  topo: number;
}

export const LOGO_PADRAO: AjusteLogo = { largura: 34, topo: 6 };

export function ajusteDaFoto(foto: FotoVitrine | null): AjusteLogo {
  return { largura: foto?.logoLargura ?? LOGO_PADRAO.largura, topo: foto?.logoTopo ?? LOGO_PADRAO.topo };
}

/** Proporção e tamanho final de cada lugar onde a foto aparece. */
export const FORMATOS: Record<LocalFoto, { largura: number; altura: number; rotulo: string }> = {
  CARROSSEL: { largura: 1200, altura: 900, rotulo: 'Carrossel' },
  ABERTURA: { largura: 1080, altura: 1920, rotulo: 'Tela de abertura' },
};

const CHAVE_ABERTURA = 'pede-pizza:foto-abertura';

export interface AberturaGuardada {
  id: string;
  imagem: string;
  logo: AjusteLogo;
}

/** Fotos do delivery configuradas no admin. */
@Injectable({ providedIn: 'root' })
export class FotosVitrineService {
  private readonly http = inject(HttpClient);

  readonly fotos = signal<FotoVitrine[]>([]);
  readonly carregadas = signal(false);
  readonly carrossel = computed(() => this.fotos().filter((foto) => foto.local === 'CARROSSEL'));
  readonly abertura = computed(() => this.fotos().find((foto) => foto.local === 'ABERTURA') ?? null);

  /** Foto de abertura guardada no aparelho: aparece na hora, antes de a API responder. */
  readonly aberturaGuardada = signal<AberturaGuardada | null>(lerAbertura());

  url(id: string): string {
    return API.vitrine.foto(id);
  }

  carregar(): void {
    this.http.get<FotoVitrine[]>(API.vitrine.fotos).subscribe({
      next: (fotos) => {
        this.fotos.set(fotos);
        this.carregadas.set(true);
        void this.guardarAbertura();
      },
      error: () => this.carregadas.set(true),
    });
  }

  adicionar(local: LocalFoto, imagem: string, logo?: AjusteLogo): Observable<FotoVitrine> {
    return this.http
      .post<FotoVitrine>(API.vitrine.fotos, { local, imagem, logoLargura: logo?.largura, logoTopo: logo?.topo })
      .pipe(tap(() => this.carregar()));
  }

  ajustarLogo(id: string, logo: AjusteLogo): Observable<FotoVitrine> {
    return this.http
      .put<FotoVitrine>(API.vitrine.logo(id), { logoLargura: logo.largura, logoTopo: logo.topo })
      .pipe(tap(() => this.carregar()));
  }

  remover(id: string): Observable<void> {
    return this.http.delete<void>(API.vitrine.foto(id)).pipe(tap(() => this.carregar()));
  }

  ordenar(ids: string[]): Observable<void> {
    return this.http.put<void>(API.vitrine.ordem, { ids }).pipe(tap(() => this.carregar()));
  }

  /** Mantém no aparelho uma cópia da foto de abertura atual (ou apaga, se tiraram). */
  private async guardarAbertura(): Promise<void> {
    const atual = this.abertura();
    const guardada = lerAbertura();
    if (!atual) {
      localStorage.removeItem(CHAVE_ABERTURA);
      this.aberturaGuardada.set(null);
      return;
    }
    const logo = ajusteDaFoto(atual);
    try {
      const imagem =
        guardada?.id === atual.id ? guardada.imagem : await paraDataUrl(await (await fetch(this.url(atual.id))).blob());
      const nova: AberturaGuardada = { id: atual.id, imagem, logo };
      if (JSON.stringify(nova) !== JSON.stringify(guardada)) {
        localStorage.setItem(CHAVE_ABERTURA, JSON.stringify(nova));
        this.aberturaGuardada.set(nova);
      }
    } catch {
      // Sem espaço ou sem rede: na próxima visita tenta de novo.
    }
  }
}

function lerAbertura(): AberturaGuardada | null {
  try {
    const texto = localStorage.getItem(CHAVE_ABERTURA);
    const guardada = texto ? (JSON.parse(texto) as AberturaGuardada) : null;
    return guardada?.imagem ? { ...guardada, logo: guardada.logo ?? LOGO_PADRAO } : null;
  } catch {
    return null;
  }
}

function paraDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(String(leitor.result));
    leitor.onerror = () => rejeitar(leitor.error);
    leitor.readAsDataURL(blob);
  });
}
