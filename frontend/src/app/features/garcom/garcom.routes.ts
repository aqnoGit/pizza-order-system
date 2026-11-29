import { Routes } from '@angular/router';
import { GarcomLayoutComponent } from './garcom-layout.component';

export const garcomRoutes: Routes = [
  {
    path: '',
    component: GarcomLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () => import('./mesas/mapa-mesas.component').then((m) => m.MapaMesasComponent),
      },
      {
        path: 'mesas/:id/comanda',
        loadComponent: () =>
          import('./comanda/gerenciamento-comanda.component').then((m) => m.GerenciamentoComandaComponent),
      },
    ],
  },
];
