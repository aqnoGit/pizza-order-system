import { PIZZARIA } from '../../core/config/pizzaria';
import { nomeDoItem } from '../../shared/util/texto';
import { ItemPedidoEntrega, PedidoEntrega, rotuloPagamentoDoPedido } from './dados';

export const WHATSAPP_PIZZARIA = PIZZARIA.whatsapp;

const ENCERRAMENTO_PEDIDO = 'Aguardo a confirmação. Obrigado! 😊';
const ENCERRAMENTO_LINK =
  '💳 Para pagar com cartão, use o link abaixo. Depois de pagar, envie aqui o print do comprovante para confirmarmos e o seu pedido ir para a cozinha.\n\n';

function encerramentoConfirmacao(pedido: PedidoEntrega): string {
  const recebido = pedido.pagamento === 'PIX' ? 'Pix' : 'pagamento';
  return `✅ Recebemos o seu ${recebido} e o pedido já foi para a cozinha.\nObrigado por pedir na ${PIZZARIA.nome}! 😊`;
}

export type NomeDoProduto = (id: string) => string | null;

const formatadorReais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const reais = (valor: number) => formatadorReais.format(valor);
const SEPARADOR = '━━━━━━━━━━━━━━━';

function numeroDoPedido(pedido: PedidoEntrega): string {
  return pedido.id.slice(-6).toUpperCase();
}

function linhasDaPizza(item: ItemPedidoEntrega, nomeDoProduto: NomeDoProduto): string[] {
  const tamanho = item.tamanho === 'GRANDE' ? 'Grande' : 'Média';
  const sabores = (item.saboresIds ?? []).map((id) => nomeDoProduto(id)).filter((nome): nome is string => !!nome);
  const fracao = sabores.length > 1 ? `1/${sabores.length} ` : '';
  const linhas = [`▪️ ${item.quantidade}x Pizza ${tamanho} — ${reais(item.subtotal)}`];
  linhas.push(...(sabores.length ? sabores : [item.nome]).map((sabor) => `   • ${fracao}${sabor}`));
  const borda = item.bordaId ? nomeDoProduto(item.bordaId) : null;
  if (borda) {
    linhas.push(`   • Borda: ${borda}`);
  }
  if (item.observacao) {
    linhas.push(`   _Obs: ${item.observacao}_`);
  }
  return linhas;
}

function linhasDoItem(item: ItemPedidoEntrega): string[] {
  const linhas = [`▪️ ${item.quantidade}x ${nomeDoItem(item.nome, item.categoria)} — ${reais(item.subtotal)}`];
  if (item.observacao) {
    linhas.push(`   _Obs: ${item.observacao}_`);
  }
  return linhas;
}

function secao(titulo: string, linhas: string[]): string[] {
  return linhas.length ? [`*${titulo}*`, ...linhas, ''] : [];
}

function montarTexto(
  titulo: string,
  encerramento: string,
  pedido: PedidoEntrega,
  nomeCliente: string | null | undefined,
  nomeDoProduto: NomeDoProduto,
): string {
  const retirada = pedido.retirada === true;
  const ehCalzone = (item: ItemPedidoEntrega) => !item.tamanho && /calzone/i.test(item.categoria ?? '');
  const pizzas = pedido.itens.filter((item) => item.tamanho);
  const calzones = pedido.itens.filter(ehCalzone);
  const outros = pedido.itens.filter((item) => !item.tamanho && !ehCalzone(item));

  const linhas: string[] = [
    `🍕 *${titulo} #${numeroDoPedido(pedido)}*`,
    retirada ? '🏪 Retirada na pizzaria' : '🛵 Delivery',
    SEPARADOR,
    '',
  ];
  if (nomeCliente) {
    linhas.push(`👤 *Cliente:* ${nomeCliente}`, '');
  }
  linhas.push(
    ...secao('PIZZAS', pizzas.flatMap((item) => linhasDaPizza(item, nomeDoProduto))),
    ...secao('CALZONES', calzones.flatMap(linhasDoItem)),
    ...secao('BEBIDAS E OUTROS', outros.flatMap(linhasDoItem)),
  );
  if (!retirada && pedido.endereco) {
    linhas.push('📍 *Endereço de entrega*', pedido.endereco, '');
  }
  if (pedido.observacao) {
    linhas.push('📝 *Observação*', pedido.observacao, '');
  }
  linhas.push(SEPARADOR, `Subtotal: ${reais(pedido.subtotal)}`);
  if (!retirada) {
    linhas.push(`Taxa de entrega: ${reais(pedido.taxa)}`);
  }
  linhas.push(
    `💰 *Total: ${reais(pedido.total)}*`,
    `💳 *Pagamento:* ${rotuloPagamentoDoPedido(pedido)}`,
    ...(pedido.trocoPara ? [`💵 *Troco para ${reais(pedido.trocoPara)}* (levar ${reais(pedido.trocoPara - pedido.total)})`] : []),
    SEPARADOR,
    '',
    encerramento,
  );
  return linhas.join('\n');
}

export function textoPedidoWhatsApp(
  pedido: PedidoEntrega,
  nomeCliente?: string | null,
  nomeDoProduto: NomeDoProduto = () => null,
): string {
  return montarTexto('NOVO PEDIDO', ENCERRAMENTO_PEDIDO, pedido, nomeCliente, nomeDoProduto);
}

export function textoConfirmacaoWhatsApp(
  pedido: PedidoEntrega,
  nomeCliente?: string | null,
  nomeDoProduto: NomeDoProduto = () => null,
): string {
  return montarTexto('PEDIDO CONFIRMADO', encerramentoConfirmacao(pedido), pedido, nomeCliente, nomeDoProduto);
}

export function textoLinkPagamentoWhatsApp(
  pedido: PedidoEntrega,
  nomeCliente?: string | null,
  nomeDoProduto: NomeDoProduto = () => null,
): string {
  return montarTexto('PEDIDO RECEBIDO', ENCERRAMENTO_LINK, pedido, nomeCliente, nomeDoProduto);
}

export function textoCobrancaWhatsApp(pedido: PedidoEntrega, nomeCliente?: string | null): string {
  const primeiroNome = nomeCliente?.trim().split(/\s+/)[0];
  const pendencia =
    pedido.pagamento === 'PIX'
      ? 'o envio do comprovante do seu pagamento'
      : 'o print do comprovante do pagamento feito pelo link que enviamos';
  return [
    `Olá${primeiroNome ? `, ${primeiroNome}` : ''}! Tudo bem? 😊`,
    '',
    `Estamos aguardando ${pendencia} para confirmar o seu pedido *#${numeroDoPedido(pedido)}*.`,
    '',
    `💰 *Total: ${reais(pedido.total)}*`,
    `💳 *Pagamento:* ${rotuloPagamentoDoPedido(pedido)}`,
    '',
    'Se você já enviou, desconsidere esta mensagem. Obrigado!',
  ].join('\n');
}

export function numeroWhatsApp(telefone: string | null): string | null {
  const digitos = (telefone ?? '').replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) {
    return `55${digitos}`;
  }
  return /^55\d{10,11}$/.test(digitos) ? digitos : null;
}

// O wa.me corrompe os emojis ao redirecionar; o api.whatsapp.com preserva.
function linkComTexto(numero: string, texto: string): string {
  return `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(texto)}`;
}

export function linkConversaWhatsApp(telefone: string | null, texto: string): string | null {
  const numero = numeroWhatsApp(telefone);
  return numero ? linkComTexto(numero, texto) : null;
}

/** Conversa livre com a pizzaria sobre o pedido: a pessoa completa a mensagem. */
export function linkMensagemWhatsApp(pedido: PedidoEntrega): string | null {
  return WHATSAPP_PIZZARIA ? linkComTexto(WHATSAPP_PIZZARIA, `Olá! Sobre o meu pedido #${numeroDoPedido(pedido)}: `) : null;
}

export function linkComprovanteWhatsApp(pedido: PedidoEntrega, nomeCliente?: string | null): string | null {
  if (!WHATSAPP_PIZZARIA) {
    return null;
  }
  const quem = nomeCliente ? ` de ${nomeCliente}` : '';
  const texto = `Olá! Segue o comprovante do Pix${quem} do pedido #${numeroDoPedido(pedido)}.`;
  return linkComTexto(WHATSAPP_PIZZARIA, texto);
}

export function linkWhatsAppPedido(
  pedido: PedidoEntrega,
  nomeCliente?: string | null,
  nomeDoProduto?: NomeDoProduto,
): string | null {
  if (!WHATSAPP_PIZZARIA) {
    return null;
  }
  return linkComTexto(WHATSAPP_PIZZARIA, textoPedidoWhatsApp(pedido, nomeCliente, nomeDoProduto));
}
