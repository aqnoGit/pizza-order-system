import { lucideHouse, lucideShoppingBag } from '@ng-icons/lucide';
import { ROTAS } from '../../core/config/caminhos';
import { Aba } from '../../shared/abas/abas.component';

/**
 * Sacola com o contorno como primeiro traço (no original ele vem por último), para a aba ativa
 * preencher só o corpo e deixar a alça e a linha de cima em branco.
 */
const sacolaPedidos = lucideShoppingBag.replace(
  /(<svg[^>]*>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)/,
  '$1$4$2$3',
);

/** Casa com o contorno primeiro, para a aba ativa preencher a casa e deixar a porta em branco. */
const casaInicio = lucideHouse.replace(/(<svg[^>]*>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)/, '$1$3$2');

export const ICONES_ABAS_ENTREGA = { casaInicio, sacolaPedidos };

export const ABAS_ENTREGA: Aba[] = [
  { rotulo: 'Início', icone: 'casaInicio', rota: ROTAS.entrega.inicio, ativaEm: /^\/entrega\/?$/, detalhesVazados: true },
  {
    rotulo: 'Pedidos',
    icone: 'sacolaPedidos',
    rota: ROTAS.entrega.pedidos,
    ativaEm: /^\/entrega\/pedidos?(\/|$)/,
    detalhesVazados: true,
  },
];
