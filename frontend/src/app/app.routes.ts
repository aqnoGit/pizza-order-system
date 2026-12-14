import { Routes } from '@angular/router';
import { perfilGuard } from './core/auth/perfil.guard';

export const routes: Routes = [
  // O endereço puro leva ao login da equipe (o cliente entra por /entrega).
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  { path: 'garcom/login', redirectTo: 'login' },
  { path: 'cozinha/login', redirectTo: 'login' },
  {
    path: 'entrega',
    loadChildren: () => import('./features/entrega/entrega.routes').then((m) => m.entregaRoutes),
  },
  {
    path: 'mockup-iphone',
    loadComponent: () => import('./features/mockup/mockup-iphone.component').then((m) => m.MockupIphoneComponent),
  },
  {
    path: 'admin',
    canActivate: [perfilGuard('ADMIN')],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: 'garcom',
    canActivate: [perfilGuard('GARCOM')],
    loadChildren: () => import('./features/garcom/garcom.routes').then((m) => m.garcomRoutes),
  },
  {
    path: 'cozinha',
    canActivate: [perfilGuard('COZINHA')],
    loadChildren: () => import('./features/cozinha/cozinha.routes').then((m) => m.cozinhaRoutes),
  },
  {
    path: 'delivery',
    canActivate: [perfilGuard('DELIVERY')],
    loadChildren: () => import('./features/delivery/delivery.routes').then((m) => m.deliveryRoutes),
  },
];
