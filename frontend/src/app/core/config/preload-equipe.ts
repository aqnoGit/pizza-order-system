import { Injectable } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, of } from 'rxjs';
import { areaDoEndereco } from './enderecos';

/**
 * Nas telas da equipe, baixa as outras telas em segundo plano logo depois de abrir a primeira:
 * trocar de tela no admin, na cozinha ou no garçom fica instantâneo, mesmo em computador antigo.
 * No endereço do cliente nada é baixado antes da hora (economiza dados no celular).
 */
@Injectable({ providedIn: 'root' })
export class PreloadDaEquipe implements PreloadingStrategy {
  preload(route: Route, carregar: () => Observable<unknown>): Observable<unknown> {
    if (areaDoEndereco() === 'cliente' || route.data?.['semPreload']) {
      return of(null);
    }
    return carregar();
  }
}
