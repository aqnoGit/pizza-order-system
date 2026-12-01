import { Routes } from '@angular/router';

export const entregaRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./entrega-layout.component').then((m) => m.EntregaLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./cardapio-entrega.component').then((m) => m.CardapioEntregaComponent),
      },
      {
        path: 'pizza/:tipo',
        loadComponent: () => import('./montar-pizza-entrega.component').then((m) => m.MontarPizzaEntregaComponent),
      },
      {
        path: 'calzone/:tipo',
        loadComponent: () => import('./montar-calzone-entrega.component').then((m) => m.MontarCalzoneEntregaComponent),
      },
      {
        path: 'entrar',
        loadComponent: () => import('./entrar-entrega.component').then((m) => m.EntrarEntregaComponent),
      },
      {
        path: 'finalizar',
        loadComponent: () => import('./finalizar-entrega.component').then((m) => m.FinalizarEntregaComponent),
      },
      {
        path: 'pedidos',
        loadComponent: () => import('./meus-pedidos-entrega.component').then((m) => m.MeusPedidosEntregaComponent),
      },
      {
        path: 'promocoes',
        loadComponent: () => import('./promocoes-entrega.component').then((m) => m.PromocoesEntregaComponent),
      },
      {
        path: 'pedido/:id',
        loadComponent: () => import('./acompanhar-pedido.component').then((m) => m.AcompanharPedidoComponent),
      },
    ],
  },
];
