import { lojaAbertaGuard } from '../../core/funcionamento/funcionamento.service';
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
        canActivate: [lojaAbertaGuard],
        loadComponent: () => import('./montar-pizza-entrega.component').then((m) => m.MontarPizzaEntregaComponent),
      },
      {
        path: 'calzone/:tipo',
        canActivate: [lojaAbertaGuard],
        loadComponent: () => import('./montar-calzone-entrega.component').then((m) => m.MontarCalzoneEntregaComponent),
      },
      {
        path: 'entrar',
        loadComponent: () => import('./entrar-entrega.component').then((m) => m.EntrarEntregaComponent),
      },
      {
        path: 'finalizar',
        canActivate: [lojaAbertaGuard],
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
        path: 'pontos',
        loadComponent: () => import('./pontos-entrega.component').then((m) => m.PontosEntregaComponent),
      },
      {
        path: 'pedido/:id',
        loadComponent: () => import('./acompanhar-pedido.component').then((m) => m.AcompanharPedidoComponent),
      },
    ],
  },
];
