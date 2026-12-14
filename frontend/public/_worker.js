// Cloudflare Pages (modo avançado): entrega os arquivos normalmente e
// 1) manda o endereço antigo (pizza-order-system.pages.dev) para os novos:
//    /entrega/... vai para o app do cliente (pedepizza.app); o resto, para o endereço da equipe;
// 2) no endereço da equipe, troca a prévia de links (WhatsApp etc.) para "Pede Pizza - Gestão".
// O index.html já vem com a prévia do Delivery.
const HOST_ANTIGO = 'pizza-order-system.pages.dev';
const SITE_CLIENTE = 'https://pedepizza.app';
const SITE_EQUIPE = 'https://ipconfig.gestor.pedepizza.app';
const HOST_EQUIPE = 'ipconfig.gestor.pedepizza.app';

const GESTAO = {
  titulo: 'Pede Pizza - Gestão',
  descricao: 'Painel da equipe do Pede Pizza.',
  imagem: '/icones/equipe-icone-512.png',
};

function enderecoNovo(url) {
  if (url.pathname === '/entrega' || url.pathname.startsWith('/entrega/')) {
    return SITE_CLIENTE + (url.pathname.slice('/entrega'.length) || '/') + url.search;
  }
  return SITE_EQUIPE + url.pathname + url.search;
}

export default {
  async fetch(requisicao, env) {
    const url = new URL(requisicao.url);
    if (url.hostname === HOST_ANTIGO) {
      return Response.redirect(enderecoNovo(url), 301);
    }
    const resposta = await env.ASSETS.fetch(requisicao);
    try {
      const tipo = resposta.headers.get('content-type') || '';
      if (!tipo.includes('text/html') || url.hostname !== HOST_EQUIPE) {
        return resposta;
      }
      const imagem = url.origin + GESTAO.imagem;
      const trocar = (valor) => ({ element: (el) => el.setAttribute('content', valor) });
      return new HTMLRewriter()
        .on('meta[property="og:title"]', trocar(GESTAO.titulo))
        .on('meta[property="og:description"]', trocar(GESTAO.descricao))
        .on('meta[property="og:image"]', trocar(imagem))
        .transform(resposta);
    } catch {
      return resposta;
    }
  },
};
