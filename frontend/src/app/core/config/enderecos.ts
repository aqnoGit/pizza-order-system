import { CanMatchFn } from '@angular/router';

/**
 * Cada endereço abre só uma parte do sistema:
 * - pedepizza.app (e www): o app do cliente, com o cardápio na raiz;
 * - ipconfig.gestor.pedepizza.app: as telas da equipe (login, admin, garçom, cozinha, delivery);
 * - localhost: as duas, para desenvolver.
 * O site antigo (pizza-order-system.pages.dev) é redirecionado pelo public/_worker.js.
 */
export const HOST_EQUIPE = 'ipconfig.gestor.pedepizza.app';
export const HOSTS_CLIENTE = ['pedepizza.app', 'www.pedepizza.app'];

export type AreaDoEndereco = 'cliente' | 'equipe' | 'ambas';

export function areaDoEndereco(host: string = location.hostname): AreaDoEndereco {
  if (host === HOST_EQUIPE) {
    return 'equipe';
  }
  if (HOSTS_CLIENTE.includes(host)) {
    return 'cliente';
  }
  return 'ambas';
}

/** Rotas da equipe: não existem no endereço do cliente. */
export const naAreaDaEquipe: CanMatchFn = () => areaDoEndereco() !== 'cliente';
/** Rotas do cliente: não existem no endereço da equipe. */
export const naAreaDoCliente: CanMatchFn = () => areaDoEndereco() !== 'equipe';
/** Só no endereço exclusivo da equipe (ex.: a raiz vira o login). */
export const soNoEnderecoDaEquipe: CanMatchFn = () => areaDoEndereco() === 'equipe';
