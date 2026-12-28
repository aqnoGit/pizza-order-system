import { lucidePizza, lucideReceiptText, lucideBadgePercent, lucideStar } from '@ng-icons/lucide';
import { ROTAS } from '../../core/config/caminhos';
import { Aba } from '../../shared/abas/abas.component';

/**
 * Comanda com o contorno como primeiro traço (no original ele vem por último), para a aba ativa
 * preencher o papel e deixar as linhas em branco. A sacola fica só para a barra "Ver sacola".
 */
const comandaPedidos = lucideReceiptText.replace(
  /(<svg[^>]*>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)/,
  '$1$5$2$3$4',
);

/** Fatia de pizza com o contorno primeiro, para a aba ativa preencher a fatia e deixar os detalhes em branco. */
const pizzaInicio = lucidePizza.replace(
  /(<svg[^>]*>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)(<path[^>]*><\/path>)/,
  '$1$6$2$3$4$5',
);

/** Selo com %: o contorno vem primeiro, então a aba ativa preenche o selo e deixa o % em branco. */
const seloPromocoes = lucideBadgePercent;

/** Estrela dos pontos: a aba ativa preenche a estrela. */
const estrelaPontos = lucideStar;

export const ICONES_ABAS_ENTREGA = { pizzaInicio, seloPromocoes, estrelaPontos, comandaPedidos };

export const ABAS_ENTREGA: Aba[] = [
  { rotulo: 'Início', icone: 'pizzaInicio', rota: ROTAS.entrega.inicio, ativaEm: /^\/?$/, detalhesVazados: true },
  {
    rotulo: 'Promoções',
    icone: 'seloPromocoes',
    rota: ROTAS.entrega.promocoes,
    ativaEm: /^\/promocoes(\/|$)/,
    detalhesVazados: true,
  },
  {
    rotulo: 'Pontos',
    icone: 'estrelaPontos',
    rota: ROTAS.entrega.pontos,
    ativaEm: /^\/pontos(\/|$)/,
    detalhesVazados: true,
  },
  {
    rotulo: 'Pedidos',
    icone: 'comandaPedidos',
    rota: ROTAS.entrega.pedidos,
    ativaEm: /^\/pedidos?(\/|$)/,
    detalhesVazados: true,
  },
];
