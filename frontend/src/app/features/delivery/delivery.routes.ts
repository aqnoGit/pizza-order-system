import { Routes } from '@angular/router';

export const deliveryRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./delivery-layout.component').then((m) => m.DeliveryLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./entregas.component').then((m) => m.EntregasComponent),
      },
    ],
  },
];
