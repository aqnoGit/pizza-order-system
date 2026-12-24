import { CanMatchFn, Route, Routes } from '@angular/router';
import { perfilGuard } from './core/auth/perfil.guard';
import { naAreaDaEquipe, naAreaDoCliente, soNoEnderecoDaEquipe } from './core/config/enderecos';

/**
 * Redirecionamento que só vale numa área. O Angular não aceita redirectTo junto com canMatch
 * na mesma rota, então o guard fica numa rota-mãe e o redirecionamento numa filha.
 */
function redirecionarSe(guard: CanMatchFn, path: string, destino: string, pathMatch?: 'full'): Route {
  return {
    path,
    pathMatch,
    canMatch: [guard],
    children: [{ path: '**', redirectTo: destino }],
  };
}

export const routes: Routes = [
  // No endereço da equipe, a raiz é o login. No do cliente (e no localhost), a raiz é o cardápio.
  redirecionarSe(soNoEnderecoDaEquipe, '', '/login', 'full'),
  {
    path: 'login',
    canMatch: [naAreaDaEquipe],
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  redirecionarSe(naAreaDaEquipe, 'garcom/login', '/login'),
  redirecionarSe(naAreaDaEquipe, 'cozinha/login', '/login'),
  {
    path: 'mockup-iphone',
    data: { semPreload: true },
    loadComponent: () => import('./features/mockup/mockup-iphone.component').then((m) => m.MockupIphoneComponent),
  },
  {
    path: 'admin',
    canMatch: [naAreaDaEquipe],
    canActivate: [perfilGuard('ADMIN')],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: 'garcom',
    canMatch: [naAreaDaEquipe],
    canActivate: [perfilGuard('GARCOM')],
    loadChildren: () => import('./features/garcom/garcom.routes').then((m) => m.garcomRoutes),
  },
  {
    path: 'cozinha',
    canMatch: [naAreaDaEquipe],
    canActivate: [perfilGuard('COZINHA')],
    loadChildren: () => import('./features/cozinha/cozinha.routes').then((m) => m.cozinhaRoutes),
  },
  {
    path: 'delivery',
    canMatch: [naAreaDaEquipe],
    canActivate: [perfilGuard('DELIVERY')],
    loadChildren: () => import('./features/delivery/delivery.routes').then((m) => m.deliveryRoutes),
  },
  // Links antigos do cliente (/entrega/... e /delivery) continuam funcionando.
  {
    path: 'entrega',
    canMatch: [naAreaDoCliente],
    children: [{ path: '**', redirectTo: ({ url }) => '/' + url.map((segmento) => segmento.path).join('/') }],
  },
  redirecionarSe(naAreaDoCliente, 'delivery', '/'),
  {
    path: '',
    canMatch: [naAreaDoCliente],
    // O app do cliente não é baixado de antemão nas telas da equipe.
    data: { semPreload: true },
    loadChildren: () => import('./features/entrega/entrega.routes').then((m) => m.entregaRoutes),
  },
  // Qualquer outro endereço volta para o início daquela área (cardápio ou login).
  { path: '**', redirectTo: '' },
];
