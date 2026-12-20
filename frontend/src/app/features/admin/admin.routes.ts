import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout.component';

export const adminRoutes: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'visao-geral' },
      {
        path: 'visao-geral',
        loadComponent: () => import('./visao-geral/visao-geral.component').then((m) => m.VisaoGeralComponent),
      },
      {
        path: 'caixa',
        loadComponent: () => import('./caixa/caixa.component').then((m) => m.CaixaComponent),
        data: { visao: 'dia' },
      },
      {
        path: 'caixa/historico',
        loadComponent: () => import('./caixa/caixa.component').then((m) => m.CaixaComponent),
        data: { visao: 'historico' },
      },
      {
        path: 'pedidos',
        loadComponent: () => import('./pedidos/pedidos.component').then((m) => m.PedidosComponent),
      },
      {
        path: 'cardapio',
        loadComponent: () => import('./cardapio/cardapio.component').then((m) => m.CardapioComponent),
      },
      {
        path: 'delivery',
        loadComponent: () => import('../delivery/entregas.component').then((m) => m.EntregasComponent),
      },
      {
        path: 'delivery/configuracoes',
        loadComponent: () =>
          import('./configuracoes-delivery/configuracoes-delivery.component').then((m) => m.ConfiguracoesDeliveryComponent),
      },
      { path: 'delivery/fotos', redirectTo: 'delivery/configuracoes' },
      { path: 'delivery/promocoes', redirectTo: 'delivery/configuracoes' },
      {
        path: 'configuracoes',
        loadComponent: () => import('./configuracoes/configuracoes.component').then((m) => m.ConfiguracoesComponent),
      },
      { path: 'entregas', redirectTo: 'delivery' },
      { path: 'equipe', redirectTo: 'configuracoes' },
      {
        path: 'garcom',
        loadChildren: () => import('../garcom/garcom.routes').then((m) => m.garcomRoutes),
      },
      {
        path: 'cozinha',
        loadChildren: () => import('../cozinha/cozinha.routes').then((m) => m.cozinhaRoutes),
      },
    ],
  },
];
