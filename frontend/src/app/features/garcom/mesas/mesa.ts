export type StatusMesa = 'LIVRE' | 'OCUPADA';

export interface Mesa {
  id: string;
  numero: number;
  status: StatusMesa;
  /** Quantidade de lugares. Ainda não vem do servidor; quando vier, o cartão mostra. */
  lugares?: number | null;
  /** Valor da comanda aberta na mesa. Ainda não vem do servidor. */
  valorComanda?: number | null;
  /** Nome do titular da mesa quando ocupada. Ainda não vem do servidor. */
  titular?: string | null;
  /** Quando a comanda aberta começou (UTC, sem fuso). Null com a mesa livre. */
  comandaAbertaEm?: string | null;
  /** Mesas inativas não recebem comanda. */
  ativa?: boolean;
}
