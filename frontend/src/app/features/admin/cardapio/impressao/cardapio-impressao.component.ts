import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, output } from '@angular/core';
import { CardapioService } from '../cardapio.service';
import {
  CARDAPIO_IMPRESSO,
  bebidasImpressas,
  bordasImpressas,
  pizzasImpressas,
  precoImpresso,
  produtosDoSalao,
} from './cardapio-impresso';

/** Até onde a letra pode diminuir para caber: 80% do tamanho do impresso continua confortável de ler. */
const ESCALA_MINIMA = 0.8;
const PASSO_DA_ESCALA = 0.02;
/** Nitidez do PDF: 3 pixels por ponto da tela deixa a letra pequena legível impressa. */
const NITIDEZ_DO_PDF = 3;

/**
 * Cardápio físico em A4 (duas páginas), no mesmo layout do PDF das pastas, com sabores e preços
 * do sistema. Não é uma tela: a tela do Cardápio cria este bloco fora da vista, ele chama a
 * impressão do navegador (dá para salvar em PDF) ou, no celular, baixa o PDF pronto, e some em seguida.
 */
@Component({
  selector: 'app-cardapio-impressao',
  template: `
    @if (!carregando()) {
      <!-- Página 1: pizzas salgadas em duas colunas, com a logo no alto da primeira. -->
      <section class="pagina">
        <div class="colunas">
          <header class="topo">
            <img class="logo" src="/logo-pede-pizza.png" alt="Pede Pizza" />
            <h1>CARDÁPIO</h1>
            <p class="subtitulo">{{ fixo.subtitulo }}</p>
            <h2 class="faixa">Pizzas Salgadas</h2>
          </header>
          @for (pizza of salgadas(); track pizza.nome; let primeira = $first) {
            <article class="item">
              <div class="item-linha">
                <strong class="nome">{{ pizza.nome }}@if (pizza.novo) {<span class="selo-novo">NOVO!</span>}</strong>
                <span class="precos">
                  @if (primeira) {
                    <span class="fatias"><small>6 fatias</small><small>8 fatias</small></span>
                  }
                  <span>{{ preco(pizza.media) }}</span><span>{{ preco(pizza.grande) }}</span>
                </span>
              </div>
              @if (pizza.descricao) {
                <p class="descricao">{{ pizza.descricao }}</p>
              }
            </article>
          }
        </div>
      </section>

      <!-- Página 2: doces, bordas e bebidas à esquerda; pagamento, Wi-Fi e almoço à direita. -->
      <section class="pagina">
        <div class="duas">
          <div class="coluna">
            <h2 class="faixa">Pizzas Doces</h2>
            @for (pizza of doces(); track pizza.nome; let primeira = $first) {
              <article class="item">
                <div class="item-linha">
                  <strong class="nome">{{ pizza.nome }}@if (pizza.novo) {<span class="selo-novo">NOVO!</span>}</strong>
                  <span class="precos">
                    @if (primeira) {
                      <span class="fatias"><small>6 fatias</small><small>8 fatias</small></span>
                    }
                    <span>{{ preco(pizza.media) }}</span><span>{{ preco(pizza.grande) }}</span>
                  </span>
                </div>
                @if (pizza.descricao) {
                  <p class="descricao">{{ pizza.descricao }}</p>
                }
              </article>
            }

            @if (bordas().length > 0) {
              <h2 class="faixa">Bordas Recheadas</h2>
              @for (borda of bordas(); track borda.nome) {
                <div class="linha-simples borda">
                  <strong>{{ borda.nome }}</strong><span class="preco">{{ preco(borda.preco) }}</span>
                </div>
              }
            }

            <h2 class="faixa">Bebidas</h2>
            @for (bebida of bebidas(); track bebida.nome) {
              @if (bebida.preco !== null) {
                <div class="linha-simples">
                  <strong>{{ bebida.nome }}</strong><span class="preco">{{ preco(bebida.preco) }}</span>
                </div>
              } @else {
                <div class="bebida-tamanhos">
                  <strong>{{ bebida.nome }}</strong>
                  @for (tamanho of bebida.tamanhos; track tamanho.nome) {
                    <div class="linha-simples tamanho">
                      <strong>{{ tamanho.nome }}</strong><span class="preco">{{ preco(tamanho.preco) }}</span>
                    </div>
                  }
                </div>
              }
            }
          </div>

          <div class="coluna direita">
            <h2 class="faixa">Formas de Pagamento</h2>
            <p class="centro">{{ fixo.formasDePagamento }}</p>
            <div class="qr">
              <strong>Pague com PIX</strong>
              <img [src]="fixo.pix.qrCode" alt="QR code do PIX" />
              <span><b>Chave CNPJ:</b> {{ fixo.pix.chave }}</span>
              <span><b>Nome:</b> {{ fixo.pix.nome }}</span>
            </div>
            <div class="qr">
              <strong>Acesso WI-FI</strong>
              <img [src]="fixo.wifi.qrCode" alt="QR code do Wi-Fi" />
              <span><b>Rede:</b> {{ fixo.wifi.rede }}</span>
              <span><b>Senha:</b> {{ fixo.wifi.senha }}</span>
            </div>

            <h2 class="faixa almoco-faixa">{{ fixo.almoco.quando }}</h2>
            <p class="chamada">{{ fixo.almoco.chamada }}</p>
            <ul class="pratos">
              @for (prato of fixo.almoco.pratos; track prato) {
                <li>{{ prato }}</li>
              }
            </ul>
            <p class="rodape-almoco">{{ fixo.almoco.rodape }}</p>
          </div>
        </div>
      </section>
    }
  `,
  styles: `
    @page { size: A4; margin: 0; }
    :host {
      /* Fora da vista na tela, mas com o tamanho da folha: o ajuste para caber precisa medir as páginas. */
      position: fixed; top: 0; left: -10000px; display: block; color: #111; background: #fff;
      font-family: Gadugi, 'Segoe UI', 'Open Sans', Arial, sans-serif;
      -webkit-print-color-adjust: exact; print-color-adjust: exact;
    }

    .pagina {
      box-sizing: border-box; width: 210mm; height: 297mm; margin: 0; padding: 12mm 9mm 10mm;
      background: #fff; overflow: hidden;
      /* Medidas do conteúdo: diminuem juntas (--escala) quando a lista não cabe na página. */
      --pt: calc(1pt * var(--escala, 1));
      --mm: calc(1mm * var(--escala, 1));
    }
    /* Duas colunas com o traço vertical no meio, como no impresso. */
    .colunas { columns: 2; column-gap: 12mm; column-rule: 0.6pt solid #555; column-fill: balance; }
    .duas { display: grid; grid-template-columns: 1fr 1fr; column-gap: 12mm; position: relative; }
    .duas::before { content: ''; position: absolute; top: 0; bottom: 0; left: 50%; border-left: 0.6pt solid #555; }
    .coluna { min-width: 0; }

    .topo { break-inside: avoid; text-align: center; }
    .logo { width: calc(42 * var(--mm)); margin-top: calc(2 * var(--mm)); filter: brightness(0); }
    h1 { margin: calc(2 * var(--mm)) 0 0; font-size: calc(23 * var(--pt)); font-weight: 400; letter-spacing: 0.02em; }
    .subtitulo { margin: 0 0 calc(5 * var(--mm)); font-size: calc(8.5 * var(--pt)); }

    /* Faixa preta com o título, entre dois traços finos. */
    .faixa {
      position: relative; margin: calc(4 * var(--mm)) 0 calc(5 * var(--mm)); padding: calc(1.6 * var(--mm)) 0; background: #111; color: #fff; text-align: center;
      font-size: calc(12 * var(--pt)); font-weight: 700; break-after: avoid;
    }
    .faixa::before, .faixa::after { content: ''; position: absolute; left: 0; right: 0; border-top: 0.6pt solid #111; }
    .faixa::before { top: -1.6mm; }
    .faixa::after { bottom: -1.6mm; }
    .coluna > .faixa:first-child { margin-top: calc(1.6 * var(--mm)); }

    .item { break-inside: avoid; margin-bottom: calc(3.6 * var(--mm)); }
    .item-linha { display: flex; align-items: flex-end; justify-content: space-between; gap: calc(3 * var(--mm)); }
    .nome { font-size: calc(11 * var(--pt)); font-weight: 700; }
    /* Selo preto inclinado logo depois do nome, na mesma linha (como no impresso). */
    .selo-novo {
      display: inline-block; margin-left: calc(1.5 * var(--mm)); padding: calc(0.3 * var(--mm)) calc(1 * var(--mm));
      background: #111; color: #fff; font-size: calc(6 * var(--pt)); font-style: italic; font-weight: 700;
      letter-spacing: 0.02em; line-height: 1.2; vertical-align: calc(2 * var(--pt)); white-space: nowrap; transform: rotate(-8deg);
    }
    .precos { position: relative; display: inline-flex; gap: calc(2 * var(--mm)); flex: none; font-size: calc(8.5 * var(--pt)); font-weight: 700; white-space: nowrap; }
    .fatias { position: absolute; right: 0; bottom: 100%; display: flex; gap: calc(2 * var(--mm)); }
    .fatias small { width: calc(13 * var(--mm)); font-size: calc(6.5 * var(--pt)); text-align: center; }
    .precos > span:not(.fatias) { min-width: calc(13 * var(--mm)); text-align: right; }
    .descricao { margin: calc(0.6 * var(--mm)) 0 0; max-width: calc(56 * var(--mm)); font-size: calc(8.5 * var(--pt)); line-height: 1.3; }

    .linha-simples { display: flex; align-items: baseline; justify-content: space-between; gap: calc(3 * var(--mm)); margin-bottom: calc(2.6 * var(--mm)); }
    .linha-simples strong { font-size: calc(10.5 * var(--pt)); }
    .linha-simples .preco { flex: none; font-size: calc(8.5 * var(--pt)); font-weight: 700; }
    .borda { margin-bottom: calc(5 * var(--mm)); }
    .bebida-tamanhos { margin-bottom: calc(2.6 * var(--mm)); }
    .bebida-tamanhos > strong { display: block; font-size: calc(10.5 * var(--pt)); }
    .tamanho { margin: calc(0.6 * var(--mm)) 0 0; }
    .tamanho strong { font-size: calc(9 * var(--pt)); }

    .direita { text-align: center; }
    .centro { margin: 0 0 calc(7 * var(--mm)); font-size: calc(9.5 * var(--pt)); }
    .qr { display: flex; flex-direction: column; align-items: center; gap: calc(0.8 * var(--mm)); margin-bottom: calc(7 * var(--mm)); font-size: calc(9 * var(--pt)); }
    .qr strong { font-size: calc(10.5 * var(--pt)); }
    .qr img { width: calc(46 * var(--mm)); height: calc(46 * var(--mm)); margin: calc(1 * var(--mm)) 0; }
    .almoco-faixa { margin-top: calc(10 * var(--mm)); font-size: calc(11 * var(--pt)); }
    .chamada { margin: calc(4 * var(--mm)) 0 calc(8 * var(--mm)); font-family: 'Champagne & Limousines', Quicksand, 'Segoe UI', sans-serif; font-size: calc(17 * var(--pt)); }
    .pratos { margin: 0; padding: 0 0 0 calc(6 * var(--mm)); list-style: none; text-align: left; font-size: calc(9.5 * var(--pt)); font-weight: 700; }
    .pratos li { max-width: calc(52 * var(--mm)); margin-bottom: calc(2.6 * var(--mm)); }
    .rodape-almoco { margin: calc(16 * var(--mm)) 0 0; font-family: 'Champagne & Limousines', Quicksand, 'Segoe UI', sans-serif; font-size: calc(10 * var(--pt)); }

    @media print {
      :host { position: static; }
      .pagina { break-after: page; }
      .pagina:last-of-type { break-after: auto; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardapioImpressaoComponent {
  private readonly cardapio = inject(CardapioService);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly fixo = CARDAPIO_IMPRESSO;
  protected readonly carregando = this.cardapio.carregando;
  private readonly produtos = computed(() => produtosDoSalao(this.cardapio.produtos()));
  protected readonly salgadas = computed(() => pizzasImpressas(this.produtos(), 'Pizza salgada'));
  protected readonly doces = computed(() => pizzasImpressas(this.produtos(), 'Pizza doce'));
  protected readonly bordas = computed(() => bordasImpressas(this.produtos()));
  protected readonly bebidas = computed(() => bebidasImpressas(this.produtos()));
  protected readonly preco = precoImpresso;
  /** Antes de abrir a impressão: páginas (1 ou 2) que nem na escala mínima couberam. */
  readonly naoCouberam = output<number[]>();
  /** A janela de impressão fechou (impressa, salva ou cancelada), ou o PDF foi baixado. */
  readonly terminou = output<void>();
  /** O PDF não pôde ser gerado. */
  readonly falhou = output<void>();
  /** No computador abre a impressão; no celular baixa o PDF. */
  readonly modo = input<'imprimir' | 'pdf'>('imprimir');

  constructor() {
    // Abre a impressão sozinho quando o cardápio, as imagens e as fontes estiverem prontos.
    let impresso = false;
    effect(() => {
      if (this.carregando() || impresso) {
        return;
      }
      impresso = true;
      setTimeout(() => void this.quandoPronto().then((naoCouberam) => this.exportar(naoCouberam)), 0);
    });
  }

  private async exportar(naoCouberam: number[]): Promise<void> {
    this.naoCouberam.emit(naoCouberam);
    if (this.modo() === 'pdf') {
      try {
        await this.baixarPdf();
      } catch {
        this.falhou.emit();
      }
      this.terminou.emit();
      return;
    }
    // No celular o print() volta na hora, com a tela de impressão ainda aberta:
    // o cardápio só sai da página quando ela fecha.
    window.addEventListener('afterprint', () => this.terminou.emit(), { once: true });
    window.print();
  }

  /** Cada página vira uma imagem nítida numa folha A4 do PDF. */
  private async baixarPdf(): Promise<void> {
    const [{ toCanvas }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const paginas = [...this.elemento.nativeElement.querySelectorAll<HTMLElement>('.pagina')];
    for (const [indice, pagina] of paginas.entries()) {
      const imagem = await toCanvas(pagina, { pixelRatio: NITIDEZ_DO_PDF, backgroundColor: '#fff' });
      if (indice > 0) {
        pdf.addPage();
      }
      pdf.addImage(imagem.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
    }
    pdf.save('cardapio-pede-pizza.pdf');
  }

  private async quandoPronto(): Promise<number[]> {
    const imagens = [...this.elemento.nativeElement.querySelectorAll('img')];
    await Promise.all(imagens.map((imagem) => imagem.decode().catch(() => undefined)));
    await document.fonts.ready;
    return this.ajustarAsPaginas();
  }

  /**
   * Cada seção fica na sua página. Se a lista cresceu e não cabe, letra e espaços diminuem juntos,
   * aos poucos, até caber ou chegar ao mínimo confortável (aí a tela avisa).
   */
  private ajustarAsPaginas(): number[] {
    const naoCouberam: number[] = [];
    this.elemento.nativeElement.querySelectorAll<HTMLElement>('.pagina').forEach((pagina, indice) => {
      const conteudo = pagina.firstElementChild as HTMLElement | null;
      if (!conteudo) {
        return;
      }
      const estilo = getComputedStyle(pagina);
      const disponivel = pagina.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom);
      let escala = 1;
      pagina.style.setProperty('--escala', '1');
      while (conteudo.scrollHeight > disponivel && escala > ESCALA_MINIMA) {
        escala = Math.max(ESCALA_MINIMA, Math.round((escala - PASSO_DA_ESCALA) * 100) / 100);
        pagina.style.setProperty('--escala', String(escala));
      }
      if (conteudo.scrollHeight > disponivel) {
        naoCouberam.push(indice + 1);
      }
    });
    return naoCouberam;
  }
}
