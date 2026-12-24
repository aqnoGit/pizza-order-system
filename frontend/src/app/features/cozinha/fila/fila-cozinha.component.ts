import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { ROTAS } from '../../../core/config/caminhos';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  signal,
  untracked,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { FilaCozinhaService } from './fila-cozinha.service';
import { ItemPedidoCozinha, PedidoCozinha } from './pedido-cozinha';
import { LIMITE_PREPARO_MS, TempoPedidoComponent } from './tempo-pedido.component';

/** Abreviações usadas na tela da cozinha para caber mais texto: "com" vira "c/" e "Peito de Peru" vira "Peito de P". */
function abreviarSabor(sabor: string): string {
  return sabor.replace(/\bcom\b/gi, 'c/').replace(/\bpeito de peru\b/gi, 'Peito de P');
}

const ESCALA_MAXIMA = 1;
const ESCALA_MINIMA = 0.25;
const FONTE_UNICA_MAXIMA = 12;
const FONTE_UNICA_MINIMA = 3;

@Component({
  viewProviders: [provideIcons({ lucideTriangleAlert })],
  imports: [NgIcon, TempoPedidoComponent],
  selector: 'app-fila-cozinha',
  templateUrl: './fila-cozinha.component.html',
  styleUrl: './fila-cozinha.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.zoom]': 'zoomTela()',
    '[style.--z]': 'zoomTela()',
    '[style.width.px]': 'zoomTela() < 1 ? larguraJanela() / zoomTela() : null',
    '[style.height.px]': 'zoomTela() < 1 ? alturaJanela() / zoomTela() : null',
  },
})
export class FilaCozinhaComponent {
  /** Largura de referência do desktop: abaixo dela a tela inteira é reduzida na mesma proporção. */
  private static readonly LARGURA_REFERENCIA = 1916;
  private static readonly LIMITE_CELULAR = 768;

  protected readonly larguraJanela = signal(window.innerWidth);
  protected readonly alturaJanela = signal(window.innerHeight);
  protected readonly zoomTela = computed(() =>
    this.larguraJanela() < FilaCozinhaComponent.LIMITE_CELULAR
      ? 1
      : Math.min(1, this.larguraJanela() / FilaCozinhaComponent.LARGURA_REFERENCIA),
  );

  @HostListener('window:resize')
  protected medirJanela(): void {
    this.larguraJanela.set(window.innerWidth);
    this.alturaJanela.set(window.innerHeight);
    this.telaCheia.set(document.fullscreenElement !== null || window.innerHeight >= window.screen.height);
  }

  /** Em tela cheia (botão do navegador ou F11) o cabeçalho some para ganhar espaço. */
  protected readonly telaCheia = signal(false);

  @HostListener('document:fullscreenchange')
  protected mudarTelaCheia(): void {
    this.medirJanela();
  }

  private readonly servico = inject(FilaCozinhaService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly audio: AudioContext | null = criarContextoDeAudio();
  private pedidoAlertado: string | null = null;

  @ViewChild('area') private areaRef?: ElementRef<HTMLElement>;
  @ViewChild('conteudo') private conteudoRef?: ElementRef<HTMLElement>;

  protected readonly escala = signal(1);
  /** O pedido em preparo passou do tempo. Só muda quando vira (true/false), não a cada segundo. */
  protected readonly atualAtrasado = signal(false);
  protected readonly menuAberto = signal(false);
  protected readonly naFila = this.servico.naFila;
  /** O pedido que a cozinha está fazendo agora. */
  protected readonly atual = computed(() => this.servico.emPreparo()[0] ?? null);
  /** Os demais pedidos em preparo, que aguardam o forno. */
  protected readonly forno = this.servico.noForno;
  /** Sem outros pedidos na fila nem no forno, o pedido atual ocupa a tela toda (a cozinha aberta). */
  protected readonly sozinho = computed(
    () => this.forno().length === 0 && this.naFila().length === 0 && this.cozinhaAberta(),
  );
  protected readonly prontos = this.servico.prontos;
  protected readonly prontoAberto = signal<string | null>(null);
  protected readonly cozinhaAberta = this.servico.cozinhaAberta;
  protected readonly modalAberto = signal(false);
  /** Dentro do admin a barra de cima já aparece; fora dele a cozinha mostra o próprio cabeçalho. */
  protected readonly ehAdmin = this.router.url.startsWith(ROTAS.admin);

  constructor() {
    // Quando a área ou o conteúdo mudam de tamanho (fonte que termina de carregar, coluna que abre,
    // zoom da janela), mede de novo. Não roda a cada segundo, só quando o tamanho muda mesmo.
    const observador = new ResizeObserver(() => this.ajustarEscala());
    afterRenderEffect(() => {
      observador.disconnect();
      this.servico.emPreparo();
      for (const elemento of [this.areaRef?.nativeElement, this.conteudoRef?.nativeElement]) {
        if (elemento) {
          observador.observe(elemento);
        }
      }
    });
    void document.fonts?.ready.then(() => this.ajustarEscala());
    // Reajusta o tamanho só quando os pedidos ou a janela mudam, e não a cada segundo do cronômetro:
    // medir a tela força o navegador a recalcular tudo, o que pesa em computador antigo.
    afterRenderEffect(() => {
      this.naFila();
      this.servico.emPreparo();
      this.forno();
      this.prontos();
      this.prontoAberto();
      this.cozinhaAberta();
      this.larguraJanela();
      this.alturaJanela();
      this.telaCheia();
      this.ajustarEscala();
    });
    effect(() => {
      if (this.servico.novosPedidos() > 0) {
        this.tocarAvisoNovoPedido();
      }
    });
    const id = setInterval(() => this.verificarAlerta(), 1000);
    const liberarSom = (): void => {
      void this.audio?.resume();
    };
    document.addEventListener('pointerdown', liberarSom);
    document.addEventListener('keydown', liberarSom);
    inject(DestroyRef).onDestroy(() => {
      observador.disconnect();
      clearInterval(id);
      document.removeEventListener('pointerdown', liberarSom);
      document.removeEventListener('keydown', liberarSom);
    });
  }

  protected alternarMenu(): void {
    this.menuAberto.update((aberto) => !aberto);
  }

  protected alternarPronto(id: string): void {
    this.prontoAberto.update((atual) => (atual === id ? null : id));
  }

  protected puxar(pedido: PedidoCozinha): void {
    this.servico.puxar(pedido);
  }

  protected enviarAoForno(pedido: PedidoCozinha): void {
    this.servico.enviarAoForno(pedido);
  }

  protected marcarPronto(pedido: PedidoCozinha): void {
    this.servico.marcarPronto(pedido);
  }

  /**
   * Atalhos do teclado numérico: 1 puxa o próximo pedido da fila, Enter manda o do preparo ao forno
   * e 0 conclui o primeiro do forno. Botões e cartões focados já respondem ao próprio Enter.
   */
  @HostListener('document:keydown', ['$event'])
  protected atalhoTeclado(evento: KeyboardEvent): void {
    if (this.modalAberto() || evento.ctrlKey || evento.altKey || evento.metaKey) {
      return;
    }
    const alvo = evento.target as HTMLElement;
    if (alvo instanceof HTMLButtonElement || alvo.closest('.cartao-fila')) {
      if (evento.key !== '1' && evento.key !== '0') {
        return;
      }
    }
    if (evento.key === '1') {
      const proximo = this.naFila()[0];
      if (proximo) {
        evento.preventDefault();
        this.puxar(proximo);
      }
    } else if (evento.key === 'Enter') {
      const pedido = this.atual();
      if (pedido) {
        evento.preventDefault();
        this.enviarAoForno(pedido);
      }
    } else if (evento.key === '0') {
      const pedido = this.forno()[0];
      if (pedido) {
        evento.preventDefault();
        this.marcarPronto(pedido);
      }
    }
  }

  protected alternarCozinha(): void {
    if (this.cozinhaAberta()) {
      this.modalAberto.set(true);
      return;
    }
    this.servico.alternarCozinha();
  }

  protected confirmarFechamento(): void {
    this.modalAberto.set(false);
    this.servico.alternarCozinha();
  }

  protected cancelarFechamento(): void {
    this.modalAberto.set(false);
  }

  protected sair(): void {
    this.auth.sair();
    void this.router.navigateByUrl(ROTAS.login);
  }

  protected rotuloLocal(pedido: PedidoCozinha): string {
    if (pedido.numeroMesa) {
      return 'Mesa ' + pedido.numeroMesa;
    }
    return pedido.retirada ? 'Retirada' : 'Entrega';
  }

  /** Sabores do cartão em preparo: "com" vira "c/" e a capitalização original é mantida. */
  protected saboresDoCartao(sabores: string[]): string {
    return sabores.map(abreviarSabor).join(' +\n');
  }

  protected temPizza(pedido: PedidoCozinha): boolean {
    return pedido.itens.some((item) => item.tipo === 'PIZZA');
  }

  /** Sabores do item; no calzone o nome "Calzone de/do/da" some e fica só o recheio. */
  protected textoSabores(item: ItemPedidoCozinha): string {
    const texto = item.sabores.map(abreviarSabor).join(' + ');
    return item.calzone ? texto.replace(/^calzone\s+(de|do|da)\s+/i, '') : texto;
  }

  protected rotuloItem(item: ItemPedidoCozinha): string {
    if (item.calzone) {
      return `${item.quantidade}x Calzone`;
    }
    if (item.tipo === 'OUTRO') {
      return `${item.quantidade}× ${item.sabores[0]}`;
    }
    return `${item.quantidade}x ${item.tamanho ?? 'Pizza'}`;
  }

  protected etiquetasFila(pedido: PedidoCozinha): string[] {
    const contagem = new Map<string, number>();
    for (const item of pedido.itens) {
      const rotulo = item.calzone ? 'Calzone' : item.tipo === 'PIZZA' ? (item.tamanho ?? 'Pizza') : null;
      if (rotulo) {
        contagem.set(rotulo, (contagem.get(rotulo) ?? 0) + item.quantidade);
      }
    }
    return [...contagem].map(([rotulo, quantidade]) => `${quantidade}x ${rotulo}`);
  }

  /** Pedido com mais de uma pizza: soma as unidades de cada tamanho (ex.: "2× Pizza G · 1× Pizza M"). */
  protected resumoTamanhos(pedido: PedidoCozinha): string | null {
    const pizzas = pedido.itens.filter((item) => item.tipo === 'PIZZA');
    if (pizzas.reduce((total, item) => total + item.quantidade, 0) < 2) {
      return null;
    }
    const contagem = new Map<string, number>();
    for (const item of pizzas) {
      const tamanho = item.tamanho ?? '';
      contagem.set(tamanho, (contagem.get(tamanho) ?? 0) + item.quantidade);
    }
    return [...contagem].map(([tamanho, quantidade]) => `${quantidade}× Pizza${tamanho ? ' ' + tamanho : ''}`).join(' · ');
  }

  /** Mais de um item no pedido: as observações ficam nos balões das pizzas. */
  protected emCartoes(pedido: PedidoCozinha): boolean {
    return pedido.itens.length > 1 && pedido.itens.some((item) => item.tipo !== 'OUTRO');
  }

  /** Um balão só por cartão: reúne a observação do item e, na primeira pizza, a do pedido. */
  protected observacoesDoCartao(pedido: PedidoCozinha, item: ItemPedidoCozinha): string[] {
    if (!this.emCartoes(pedido)) {
      return [];
    }
    const textos: string[] = [];
    if (this.ehPrimeiraPizza(pedido, item) && pedido.observacao) {
      textos.push(pedido.observacao);
    }
    if (item.observacao) {
      textos.push(item.observacao);
    }
    return textos;
  }

  /** A observação do pedido vai no balão da primeira pizza. */
  protected ehPrimeiraPizza(pedido: PedidoCozinha, item: ItemPedidoCozinha): boolean {
    return pedido.itens.find((i) => i.tipo !== 'OUTRO') === item;
  }

  /** Pedido com um item só: as observações ficam embaixo de tudo. */
  protected observacaoRodape(pedido: PedidoCozinha): string[] {
    return this.emCartoes(pedido) ? [] : this.observacoesDo(pedido);
  }

  protected observacoesDo(pedido: PedidoCozinha): string[] {
    const itens = pedido.itens
      .filter((item) => item.observacao)
      .map((item) =>
        pedido.itens.length === 1
          ? (item.observacao as string)
          : `${item.quantidade}× ${item.sabores.join(' + ')}: ${item.observacao}`,
      );
    return pedido.observacao ? [pedido.observacao, ...itens] : itens;
  }

  private ajustarEscala(): void {
    const area = this.areaRef?.nativeElement;
    const conteudo = this.conteudoRef?.nativeElement;
    if (!area || !conteudo) {
      return;
    }
    const alturaArea = area.getBoundingClientRect().height;
    if (alturaArea <= 0) {
      return;
    }
    if (conteudo.classList.contains('unico')) {
      this.ajustarFonteUnica(area, conteudo);
      return;
    }
    // Acha de uma vez o maior tamanho que cabe na área (busca binária, umas 8 medições), em vez de
    // ir se aproximando a cada redesenho da tela.
    const limite = alturaArea * 0.97;
    const caberia = (escala: number): boolean => {
      conteudo.style.zoom = String(escala);
      return conteudo.getBoundingClientRect().height <= limite;
    };
    let escala = ESCALA_MINIMA;
    if (caberia(ESCALA_MAXIMA)) {
      escala = ESCALA_MAXIMA;
    } else {
      let cabe = ESCALA_MINIMA;
      let naoCabe = ESCALA_MAXIMA;
      while (naoCabe - cabe > 0.01) {
        const meio = (cabe + naoCabe) / 2;
        if (caberia(meio)) {
          cabe = meio;
        } else {
          naoCabe = meio;
        }
      }
      escala = cabe;
    }
    conteudo.style.zoom = String(escala);
    if (Math.abs(escala - untracked(this.escala)) > 0.005) {
      this.escala.set(escala);
    }
  }

  /** Pizza única: diminui a fonte dos sabores até o texto inteiro caber na área, sem cortar. */
  private ajustarFonteUnica(area: HTMLElement, conteudo: HTMLElement): void {
    const sabores = conteudo.querySelector<HTMLElement>('.sabores');
    if (!sabores) {
      return;
    }
    const limite = area.getBoundingClientRect().bottom;
    const aplicar = (tamanho: number): void => {
      sabores.style.fontSize = `calc(${tamanho}vw / var(--z, 1))`;
    };
    /** Mede só o texto (não a caixa esticada): quantas linhas ocupa e se passa do fim da área. */
    const transborda = (): boolean => {
      const intervalo = document.createRange();
      intervalo.selectNodeContents(sabores);
      const caixa = sabores.getBoundingClientRect();
      const passaDaLargura = Array.from(intervalo.getClientRects()).some(
        (linha) => linha.right > caixa.right + 1 || linha.left < caixa.left - 1,
      );
      return intervalo.getBoundingClientRect().bottom > limite || passaDaLargura;
    };
    aplicar(FONTE_UNICA_MAXIMA);
    if (!transborda()) {
      return;
    }
    // Busca binária, de 0,25 em 0,25: umas 6 medições em vez de até 36.
    let cabe = FONTE_UNICA_MINIMA;
    let naoCabe = FONTE_UNICA_MAXIMA;
    while (naoCabe - cabe > 0.25) {
      const meio = Math.round(((cabe + naoCabe) / 2) * 4) / 4;
      aplicar(meio);
      if (transborda()) {
        naoCabe = meio;
      } else {
        cabe = meio;
      }
    }
    aplicar(cabe);
  }

  private verificarAlerta(): void {
    const pedido = this.atual();
    const atrasado = !!pedido && pedido.iniciadoEm !== null && Date.now() - pedido.iniciadoEm > LIMITE_PREPARO_MS;
    this.atualAtrasado.set(atrasado);
    if (!pedido || !atrasado || this.pedidoAlertado === pedido.id) {
      return;
    }
    this.pedidoAlertado = pedido.id;
    this.tocarAlerta();
  }

  private tocarAvisoNovoPedido(): void {
    const contexto = this.audio;
    if (!contexto || contexto.state !== 'running') {
      return;
    }
    // Sino de pedido: três toques rápidos subindo de tom ("tlin-tlin-tlin").
    [1568, 1976, 2349].forEach((nota, i) => tocarSino(contexto, nota, contexto.currentTime + i * 0.14));
  }

  private tocarAlerta(): void {
    const contexto = this.audio;
    if (!contexto || contexto.state !== 'running') {
      return;
    }
    for (let i = 0; i < 3; i++) {
      const oscilador = contexto.createOscillator();
      const volume = contexto.createGain();
      const inicio = contexto.currentTime + i * 0.4;
      oscilador.type = 'square';
      oscilador.frequency.value = 880;
      volume.gain.value = 0.2;
      oscilador.connect(volume).connect(contexto.destination);
      oscilador.start(inicio);
      oscilador.stop(inicio + 0.25);
    }
  }
}

/**
 * Um toque de sininho: parciais inarmônicos de sino (1 : 2,76 : 5,40), ataque seco e o som
 * morrendo rápido, os agudos antes dos graves.
 */
function tocarSino(contexto: AudioContext, fundamental: number, inicio: number): void {
  const parciais = [
    { razao: 1, volume: 0.3, duracao: 0.9 },
    { razao: 2.76, volume: 0.12, duracao: 0.45 },
    { razao: 5.4, volume: 0.05, duracao: 0.25 },
  ];
  for (const parcial of parciais) {
    const oscilador = contexto.createOscillator();
    const volume = contexto.createGain();
    oscilador.type = 'sine';
    oscilador.frequency.value = fundamental * parcial.razao;
    volume.gain.setValueAtTime(0.0001, inicio);
    volume.gain.exponentialRampToValueAtTime(parcial.volume, inicio + 0.004);
    volume.gain.exponentialRampToValueAtTime(0.0001, inicio + parcial.duracao);
    oscilador.connect(volume).connect(contexto.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + parcial.duracao + 0.05);
  }
}

function criarContextoDeAudio(): AudioContext | null {
  try {
    return new AudioContext();
  } catch {
    return null;
  }
}
