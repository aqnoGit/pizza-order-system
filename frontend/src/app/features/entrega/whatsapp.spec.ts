import { PedidoEntrega } from './dados';
import {
  linkConversaWhatsApp,
  numeroWhatsApp,
  textoCobrancaWhatsApp,
  textoConfirmacaoWhatsApp,
  textoLinkPagamentoWhatsApp,
  textoPedidoWhatsApp,
} from './whatsapp';

const PEDIDO: PedidoEntrega = {
  id: '00000000-0000-0000-0000-000000abc123',
  criadoEm: '2026-01-01T10:00:00',
  status: 'RECEBIDO',
  itens: [{ nome: 'Atum', quantidade: 1, subtotal: 51, tamanho: 'MEDIA', saboresIds: ['a', 'b'], bordaId: 'c' }],
  endereco: 'Rua A, 1 - Centro',
  pagamento: 'PIX',
  observacao: '',
  subtotal: 51,
  taxa: 5,
  total: 56,
};
const NOMES: Record<string, string> = { a: 'Atum', b: 'Baiana', c: 'Cheddar' };
const nome = (id: string) => NOMES[id] ?? null;

describe('mensagens do WhatsApp', () => {
  it('a confirmação leva o resumo e avisa que o Pix foi recebido', () => {
    const texto = textoConfirmacaoWhatsApp(PEDIDO, 'Ana', nome);

    expect(texto).toContain('PEDIDO CONFIRMADO #ABC123');
    expect(texto).toContain('1/2 Atum');
    expect(texto).toContain('1/2 Baiana');
    expect(texto).toContain('Borda: Cheddar');
    expect(texto).toContain('Recebemos o seu Pix');
    expect(texto).not.toContain('Aguardo a confirmação');
  });

  it('no cartão a confirmação não fala em Pix', () => {
    const texto = textoConfirmacaoWhatsApp({ ...PEDIDO, pagamento: 'CARTAO' }, 'Ana', nome);

    expect(texto).toContain('Recebemos o seu pagamento');
    expect(texto).not.toContain('Pix');
  });

  it('a mensagem do cartão termina pronta para colar o link', () => {
    const texto = textoLinkPagamentoWhatsApp({ ...PEDIDO, pagamento: 'CARTAO' }, 'Ana', nome);

    expect(texto).toContain('PEDIDO RECEBIDO #ABC123');
    expect(texto).toContain('envie aqui o print do comprovante');
    expect(texto.endsWith('\n\n')).toBe(true);
  });

  it('a mensagem do cliente continua pedindo a confirmação', () => {
    const texto = textoPedidoWhatsApp(PEDIDO, 'Ana', nome);

    expect(texto).toContain('NOVO PEDIDO #ABC123');
    expect(texto).toContain('Aguardo a confirmação');
  });

  it('a cobrança pede o comprovante no Pix e no link do cartão', () => {
    const pix = textoCobrancaWhatsApp(PEDIDO, 'Ana Souza');
    const cartao = textoCobrancaWhatsApp({ ...PEDIDO, pagamento: 'CARTAO' }, null);

    expect(pix).toContain('Olá, Ana!');
    expect(pix).toContain('Estamos aguardando o envio do comprovante do seu pagamento');
    expect(pix).toContain('#ABC123');
    expect(cartao).toContain('Olá!');
    expect(cartao).toContain('print do comprovante do pagamento feito pelo link');
  });

  it('mostra o troco quando o cliente pediu', () => {
    const texto = textoPedidoWhatsApp({ ...PEDIDO, pagamento: 'DINHEIRO', trocoPara: 100 }).replace(/\u00a0/g, ' ');

    expect(texto).toContain('Troco para R$ 100,00* (levar R$ 44,00)');
    expect(textoPedidoWhatsApp(PEDIDO)).not.toContain('Troco');
  });

  it('coloca o código do Brasil no telefone cadastrado', () => {
    expect(numeroWhatsApp('74999271239')).toBe('5574999271239');
    expect(numeroWhatsApp('(74) 99927-1239')).toBe('5574999271239');
    expect(numeroWhatsApp('5574999271239')).toBe('5574999271239');
    expect(numeroWhatsApp('55999271239')).toBe('5555999271239');
  });

  it('não monta link sem um telefone válido', () => {
    expect(linkConversaWhatsApp(null, 'oi')).toBeNull();
    expect(linkConversaWhatsApp('123', 'oi')).toBeNull();
    expect(linkConversaWhatsApp('74999271239', 'oi')).toBe(
      'https://api.whatsapp.com/send?phone=5574999271239&text=oi',
    );
    expect(linkConversaWhatsApp('74999271239', 'oi 😊 & tchau')).toContain('text=oi%20%F0%9F%98%8A%20%26%20tchau');
  });
});
