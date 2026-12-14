import { ItemComanda } from './comanda';

export interface DadosPreConta {
  mesa: string;
  itens: ItemComanda[];
  total: number;
  pessoas: number;
  emitidaEm: Date;
  /** Endereço completo da logo; sem ela o cupom mostra o nome em texto. */
  logoUrl?: string;
}

/** "Pizza G", "Pizza M", "Calzone"; vazio para os demais produtos. */
export function tipoDoItem(item: Pick<ItemComanda, 'categoria' | 'tamanho'>): string {
  const categoria = item.categoria ?? '';
  if (categoria.startsWith('Pizza')) {
    return item.tamanho === 'GRANDE' ? 'Pizza G' : item.tamanho === 'MEDIA' ? 'Pizza M' : 'Pizza';
  }
  return categoria === 'Calzone' ? 'Calzone' : '';
}

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function dataHora(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${dois(data.getDate())}/${dois(data.getMonth() + 1)}/${data.getFullYear()} ${dois(data.getHours())}:${dois(data.getMinutes())}`;
}

/** Monta o recibo da mesa em HTML no formato de cupom (80mm), pronta para a janela de impressão. */
export function montarPreConta(dados: DadosPreConta): string {
  const linhas = dados.itens
    .filter((item) => item.status !== 'CANCELADO')
    .map(
      (item) => `
        <tr>
          <td class="qtd">${item.quantidade}x</td>
          <td>${tipoDoItem(item) ? `<b>${tipoDoItem(item)}</b> · ` : ''}${escapar(item.nome)}</td>
          <td class="valor">${reais.format(item.subtotal)}</td>
        </tr>`,
    )
    .join('');
  const divisao =
    dados.pessoas > 1
      ? `<p class="linha"><span>Dividido por ${dados.pessoas}</span><span>${reais.format(dados.total / dados.pessoas)} cada</span></p>`
      : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Recibo · ${escapar(dados.mesa)}</title>
<style>
  @page { size: 80mm auto; margin: 4mm; }
  * { box-sizing: border-box; }
  body { width: 72mm; margin: 0 auto; font-family: 'Courier New', monospace; font-size: 12px; color: #000; }
  h1 { margin: 0; font-size: 16px; text-align: center; letter-spacing: 1px; }
  /* Logo em preto chapado, que sai bem em impressora térmica. */
  .logo { display: block; width: 46mm; margin: 0 auto 4px; filter: brightness(0); }
  .centro { margin: 2px 0; text-align: center; }
  hr { border: none; border-top: 1px dashed #000; margin: 8px 0; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 2px 0; vertical-align: top; }
  .qtd { width: 28px; }
  .valor { text-align: right; white-space: nowrap; padding-left: 6px; }
  .linha { display: flex; justify-content: space-between; margin: 3px 0; }
  .total { font-size: 15px; font-weight: bold; }
  .rodape { margin-top: 10px; font-size: 11px; text-align: center; }
</style>
</head>
<body>
  ${dados.logoUrl ? `<img class="logo" src="${escapar(dados.logoUrl)}" alt="Pede Pizza" />` : '<h1>PEDE PIZZA</h1>'}
  <p class="centro">RECIBO · ${escapar(dados.mesa.toUpperCase())}</p>
  <p class="centro">${dataHora(dados.emitidaEm)}</p>
  <hr />
  <table>${linhas}</table>
  <hr />
  <p class="linha total"><span>TOTAL</span><span>${reais.format(dados.total)}</span></p>
  ${divisao}
  <hr />
  <p class="rodape">Não é documento fiscal.<br />Obrigado pela preferência!</p>
</body>
</html>`;
}

/** Imprime o HTML num iframe escondido, para não imprimir a tela inteira do sistema. */
export function imprimirHtml(html: string): void {
  const quadro = document.createElement('iframe');
  quadro.setAttribute('aria-hidden', 'true');
  quadro.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(quadro);
  const janela = quadro.contentWindow;
  if (!janela) {
    quadro.remove();
    return;
  }
  janela.document.open();
  janela.document.write(html);
  janela.document.close();
  const remover = () => setTimeout(() => quadro.remove(), 500);
  janela.addEventListener('afterprint', remover, { once: true });
  const imprimir = () => {
    janela.focus();
    janela.print();
    // Navegadores que não disparam afterprint: remove depois de um tempo.
    setTimeout(() => quadro.isConnected && quadro.remove(), 60_000);
  };
  // Espera a logo carregar (até 3s) para ela sair no cupom.
  const imagens = Array.from(janela.document.images).filter((imagem) => !imagem.complete);
  if (imagens.length === 0) {
    setTimeout(imprimir, 100);
    return;
  }
  let pendentes = imagens.length;
  let impresso = false;
  const pronto = () => {
    if (!impresso && --pendentes <= 0) {
      impresso = true;
      imprimir();
    }
  };
  imagens.forEach((imagem) => {
    imagem.addEventListener('load', pronto, { once: true });
    imagem.addEventListener('error', pronto, { once: true });
  });
  setTimeout(() => {
    if (!impresso) {
      impresso = true;
      imprimir();
    }
  }, 3000);
}
