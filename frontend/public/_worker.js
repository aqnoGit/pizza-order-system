// Cloudflare Pages (modo avançado): entrega os arquivos normalmente e só ajusta a prévia de
// links (WhatsApp etc.) das páginas da equipe, que não são do app do cliente.
// O index.html já vem com a prévia do Delivery; aqui ela vira "Pede Pizza - Gestão".
const GESTAO = {
  titulo: 'Pede Pizza - Gestão',
  descricao: 'Painel da equipe da Pede Pizza.',
  imagem: '/icones/equipe-icone-512.png',
};

export default {
  async fetch(requisicao, env) {
    const resposta = await env.ASSETS.fetch(requisicao);
    try {
      const url = new URL(requisicao.url);
      const tipo = resposta.headers.get('content-type') || '';
      if (!tipo.includes('text/html') || url.pathname.startsWith('/entrega')) {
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
