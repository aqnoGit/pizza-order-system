import { lucideHouse, lucideShoppingBag } from '@ng-icons/lucide';
import { ROTAS } from '../../core/config/caminhos';
import { Aba } from '../../shared/abas/abas.component';

export const ICONES_ABAS_ENTREGA = { lucideHouse, lucideShoppingBag };

export const ABAS_ENTREGA: Aba[] = [
  { rotulo: 'Início', icone: 'lucideHouse', rota: ROTAS.entrega.inicio, ativaEm: /^\/entrega\/?$/ },
  { rotulo: 'Pedidos', icone: 'lucideShoppingBag', rota: ROTAS.entrega.pedidos, ativaEm: /^\/entrega\/pedidos?(\/|$)/ },
];
