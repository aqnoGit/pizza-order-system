import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { FilaCozinhaService } from './fila-cozinha.service';
import { ItemPedidoCozinha, PedidoCozinha } from './pedido-cozinha';

const MINUTO_MS = 60000;
const LIMITE_PREPARO_MS = 5 * MINUTO_MS;
const ESCALA_MAXIMA = 1.6;
const ESCALA_MINIMA = 0.5;

@Component({
  selector: 'app-fila-cozinha',
  templateUrl: './fila-cozinha.component.html',
  styleUrl: './fila-cozinha.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilaCozinhaComponent {
  private readonly servico = inject(FilaCozinhaService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly agora = signal(Date.now());
  private readonly audio: AudioContext | null = criarContextoDeAudio();
  private pedidoAlertado: string | null = null;

  @ViewChild('area') private areaRef?: ElementRef<HTMLElement>;
  @ViewChild('conteudo') private conteudoRef?: ElementRef<HTMLElement>;

  protected readonly escala = signal(1);
  protected readonly menuAberto = signal(false);
  protected readonly naFila = this.servico.naFila;
  /** O pedido que a cozinha está fazendo agora. */
  protected readonly atual = computed(() => this.servico.emPreparo()[0] ?? null);
  /** Os demais pedidos em preparo, que aguardam o forno. */
  protected readonly forno = this.servico.noForno;
  protected readonly prontos = this.servico.prontos;
  protected readonly prontoAberto = signal<string | null>(null);
  protected readonly cozinhaAberta = this.servico.cozinhaAberta;
  protected readonly modalAberto = signal(false);
  /** Dentro do admin a barra de cima já aparece; fora dele a cozinha mostra o próprio cabeçalho. */
  protected readonly ehAdmin = this.router.url.startsWith('/admin');

  constructor() {
    afterEveryRender(() => this.ajustarEscala());
    effect(() => {
      if (this.servico.novosPedidos() > 0) {
        this.tocarAvisoNovoPedido();
      }
    });
    const id = setInterval(() => {
      this.agora.set(Date.now());
      this.verificarAlerta();
    }, 1000);
    const liberarSom = (): void => {
      void this.audio?.resume();
    };
    document.addEventListener('pointerdown', liberarSom);
    document.addEventListener('keydown', liberarSom);
    inject(DestroyRef).onDestroy(() => {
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
    void this.router.navigateByUrl('/login');
  }

  protected tempoDesde(momento: number): string {
    const minutos = Math.max(0, Math.floor((this.agora() - momento) / MINUTO_MS));
    return minutos < 1 ? 'agora' : `há ${minutos} min`;
  }

  protected cronometro(pedido: PedidoCozinha): string {
    const restante = LIMITE_PREPARO_MS - this.decorridoPreparo(pedido);
    if (restante >= 0) {
      return formatarTempo(restante);
    }
    return `+${formatarTempo(-restante)}`;
  }

  protected atrasado(pedido: PedidoCozinha): boolean {
    return this.decorridoPreparo(pedido) > LIMITE_PREPARO_MS;
  }

  protected maiusculo(sabores: string[]): string {
    return sabores.join(' + ').toUpperCase();
  }

  protected rotuloItem(item: ItemPedidoCozinha): string {
    if (item.tipo === 'OUTRO') {
      return `${item.quantidade}× ${item.sabores[0]}`;
    }
    return `${item.quantidade} - Pizza${item.tamanho ? ' ' + item.tamanho : ''}`;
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

  private decorridoPreparo(pedido: PedidoCozinha): number {
    return pedido.iniciadoEm === null ? 0 : this.agora() - pedido.iniciadoEm;
  }

  private ajustarEscala(): void {
    const area = this.areaRef?.nativeElement;
    const conteudo = this.conteudoRef?.nativeElement;
    if (!area || !conteudo) {
      return;
    }
    const escalaAtual = this.escala();
    const alturaConteudo = conteudo.getBoundingClientRect().height;
    const alturaArea = area.getBoundingClientRect().height;
    if (alturaConteudo <= 0 || alturaArea <= 0) {
      return;
    }
    const proposta = Math.min(
      ESCALA_MAXIMA,
      Math.max(ESCALA_MINIMA, escalaAtual * ((alturaArea * 0.97) / alturaConteudo)),
    );
    if (Math.abs(proposta - escalaAtual) > 0.02) {
      this.escala.set(proposta);
    }
  }

  private verificarAlerta(): void {
    const pedido = this.atual();
    if (!pedido || !this.atrasado(pedido) || this.pedidoAlertado === pedido.id) {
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
    // Dois tons curtos e suaves, diferentes do alarme de atraso.
    [659, 988].forEach((frequencia, i) => {
      const oscilador = contexto.createOscillator();
      const volume = contexto.createGain();
      const inicio = contexto.currentTime + i * 0.18;
      oscilador.type = 'sine';
      oscilador.frequency.value = frequencia;
      volume.gain.setValueAtTime(0.0001, inicio);
      volume.gain.exponentialRampToValueAtTime(0.4, inicio + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.3);
      oscilador.connect(volume).connect(contexto.destination);
      oscilador.start(inicio);
      oscilador.stop(inicio + 0.32);
    });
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

function criarContextoDeAudio(): AudioContext | null {
  try {
    return new AudioContext();
  } catch {
    return null;
  }
}

function formatarTempo(milissegundos: number): string {
  const minutos = Math.floor(milissegundos / MINUTO_MS);
  const segundos = Math.floor((milissegundos % MINUTO_MS) / 1000);
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
}
