import { Routes } from '@angular/router';
import { perfilGuard } from './core/auth/perfil.guard';
import { naAreaDaEquipe, naAreaDoCliente, soNoEnderecoDaEquipe } from './core/config/enderecos';

export const routes: Routes = [
  // No endereço da equipe, a raiz é o login. No do cliente (e no localhost), a raiz é o cardápio.
  { path: '', pathMatch: 'full', canMatch: [soNoEnderecoDaEquipe], redirectTo: 'login' },
  {
    path: 'login',
    canMatch: [naAreaDaEquipe],
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  { path: 'garcom/login', canMatch: [naAreaDaEquipe], redirectTo: 'login' },
  { path: 'cozinha/login', canMatch: [naAreaDaEquipe], redirectTo: 'login' },
  {
    path: 'mockup-iphone',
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
  { path: 'delivery', canMatch: [naAreaDoCliente], redirectTo: '' },
  {
    path: '',
    canMatch: [naAreaDoCliente],
    loadChildren: () => import('./features/entrega/entrega.routes').then((m) => m.entregaRoutes),
  },
  // Qualquer outro endereço volta para o início daquela área (cardápio ou login).
  { path: '**', redirectTo: '' },
];
