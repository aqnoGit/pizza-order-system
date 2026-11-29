import { Routes } from '@angular/router';

export const cozinhaRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./fila/fila-cozinha.component').then((m) => m.FilaCozinhaComponent),
  },
];
