import { ItemPedidoEntrega, PedidoEntrega, ROTULO_PAGAMENTO } from './dados';

export const WHATSAPP_PIZZARIA = '5574999271239';

const formatadorReais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function textoPedidoWhatsApp(pedido: PedidoEntrega, nomeCliente?: string | null): string {
  const retirada = pedido.retirada === true;
  const linhaDeItem = (item: ItemPedidoEntrega, rotulo: string) =>
    `${item.quantidade}x ${rotulo} - ${formatadorReais.format(item.subtotal)}`;
  const secaoDe = (titulo: string, itens: string[]) => (itens.length ? [`*${titulo}*`, ...itens, ''] : []);
  const ehCalzone = (item: ItemPedidoEntrega) => !item.tamanho && /calzone/i.test(item.categoria ?? '');
  const pizzas = pedido.itens.filter((item) => item.tamanho);
  const calzones = pedido.itens.filter(ehCalzone);
  const outros = pedido.itens.filter((item) => !item.tamanho && !ehCalzone(item));

  const linhas: string[] = [`*Pedido:* #${pedido.id.slice(-6).toUpperCase()}`, ''];
  if (nomeCliente) {
    linhas.push(`*Cliente:* ${nomeCliente}`, '');
  }
  linhas.push(
    ...secaoDe('PIZZAS', pizzas.map((item) => linhaDeItem(item, `${item.tamanho === 'GRANDE' ? 'G' : 'M'} · ${item.nome}`))),
    ...secaoDe('CALZONES', calzones.map((item) => linhaDeItem(item, item.nome))),
    ...secaoDe('OUTROS', outros.map((item) => linhaDeItem(item, item.nome))),
  );
  if (retirada) {
    linhas.push('*RETIRADA NA PIZZARIA*', '');
  } else {
    linhas.push('*ENTREGA*', `Endereço: ${pedido.endereco}`, `Taxa de entrega: ${formatadorReais.format(pedido.taxa)}`, '');
  }
  linhas.push(`*Pagamento:* ${ROTULO_PAGAMENTO[pedido.pagamento]}`, '');
  if (pedido.observacao) {
    linhas.push(`*Observação:* ${pedido.observacao}`, '');
  }
  linhas.push(`*Total:* ${formatadorReais.format(pedido.total)}`);
  return linhas.join('\n');
}

export function linkComprovanteWhatsApp(pedido: PedidoEntrega, nomeCliente?: string | null): string | null {
  if (!WHATSAPP_PIZZARIA) {
    return null;
  }
  const quem = nomeCliente ? ` de ${nomeCliente}` : '';
  const texto = `Olá! Segue o comprovante do Pix${quem} do pedido #${pedido.id.slice(-6)}.`;
  return `https://wa.me/${WHATSAPP_PIZZARIA}?text=${encodeURIComponent(texto)}`;
}

export function linkWhatsAppPedido(pedido: PedidoEntrega, nomeCliente?: string | null): string | null {
  if (!WHATSAPP_PIZZARIA) {
    return null;
  }
  return `https://wa.me/${WHATSAPP_PIZZARIA}?text=${encodeURIComponent(textoPedidoWhatsApp(pedido, nomeCliente))}`;
}
