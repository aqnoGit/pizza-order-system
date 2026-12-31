import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { AjusteLogo, FORMATOS, LOGO_PADRAO, LocalFoto } from '../../../core/vitrine/fotos-vitrine.service';
import { TelaAberturaComponent } from '../../../shared/tela-abertura/tela-abertura.component';
import { ControlesLogoComponent } from './controles-logo.component';
import { Enquadramento, Medidas, areaDaFoto, centralizado, comZoom, limitar } from './recorte';

/** Tamanho da moldura de recorte na tela, na mesma proporção da foto final. */
const MOLDURAS: Record<LocalFoto, { largura: number; altura: number }> = {
  CARROSSEL: { largura: 400, altura: 300 },
  ABERTURA: { largura: 236, altura: 420 },
};

const ZOOM_MAXIMO = 3;

/**
 * Enquadra a foto antes de salvar: arrastar move, o controle dá zoom e o celular ao lado
 * mostra como vai ficar no delivery. Sai já recortada no tamanho final.
 */
@Component({
  selector: 'app-editor-foto',
  imports: [TelaAberturaComponent, ControlesLogoComponent],
  template: `
    <div class="fundo" (click)="cancelar.emit()">
      <div class="janela" [class.cheia]="telaCheia()" role="dialog" aria-label="Enquadrar foto" (click)="$event.stopPropagation()">
        <h2>Enquadrar foto · {{ formato().rotulo }}</h2>
        <p class="dica">Arraste a foto para posicionar e use o zoom. Ao lado, a prévia no celular.</p>

        <div class="corpo">
          <div class="editor">
            <div
              class="moldura"
              [style.width.px]="moldura().largura"
              [style.height.px]="moldura().altura"
              (pointerdown)="comecarArrasto($event)"
              (pointermove)="arrastar($event)"
              (pointerup)="terminarArrasto()"
              (pointercancel)="terminarArrasto()"
              (wheel)="rolar($event)"
            >
              @if (url(); as src) {
                <img
                  [src]="src"
                  alt=""
                  draggable="false"
                  [style.width.px]="larguraExibida()"
                  [style.transform]="'translate(' + enquadramento().x + 'px,' + enquadramento().y + 'px)'"
                  (load)="aoCarregar($event)"
                  (error)="erro.set(true)"
                />
              }
              @if (telaCheia() && local() === 'ABERTURA') {
                <app-tela-abertura class="sobreposicao" [logoLargura]="logo().largura" [logoTopo]="logo().topo" />
              }
              @if (erro()) {
                <p class="erro">Não foi possível abrir esta foto. Escolha outra.</p>
              }
            </div>
            <label class="zoom">
              <span>Zoom</span>
              <input
                type="range"
                min="1"
                [max]="zoomMaximo"
                step="0.01"
                [value]="enquadramento().zoom"
                (input)="mudarZoom($event)"
              />
            </label>
            @if (local() === 'ABERTURA') {
              <app-controles-logo [ajuste]="logo()" (alterado)="logo.set($event)" />
            }
          </div>

          @if (!telaCheia()) {
          <div class="celular" aria-label="Prévia no celular">
            @if (local() === 'ABERTURA') {
              <app-tela-abertura class="tela" [imagem]="previa()" [logoLargura]="logo().largura" [logoTopo]="logo().topo" />
            } @else {
              <div class="tela inicio">
                <div class="topo"><img src="logo-branca.png" alt="" /></div>
                <div class="conteudo">
                  <p class="ola">Boa noite!</p>
                  <p class="pergunta">O que vai querer hoje?</p>
                  @if (previa(); as src) {
                    <img class="foto-carrossel" [src]="src" alt="" />
                  }
                  <div class="pontos"><span class="atual"></span><span></span><span></span></div>
                  <p class="secao">Pizzas</p>
                  <div class="linha"><span></span><b></b></div>
                  <div class="linha"><span></span><b></b></div>
                  <p class="secao">Calzones</p>
                  <div class="linha"><span></span><b></b></div>
                </div>
              </div>
            }
          </div>
          }
        </div>

        <div class="acoes">
          <button type="button" class="botao secundario" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="botao" [disabled]="!pronta() || salvando()" (click)="confirmar()">
            {{ salvando() ? 'Salvando...' : 'Salvar foto' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .fundo { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0, 0, 0, 0.45); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
    .janela { max-width: 100%; max-height: 100%; overflow: auto; box-sizing: border-box; padding: 24px 28px; border-radius: 16px; background: #fff; }
    h2 { margin: 0 0 4px; font-family: var(--fonte-titulo); font-size: 24px; font-weight: 400; }
    .dica { margin: 0 0 20px; color: #6b6b6b; font-size: 14px; }
    .corpo { display: flex; flex-wrap: wrap; gap: 32px; align-items: flex-start; justify-content: center; }
    .editor { display: flex; flex-direction: column; gap: 14px; }
    .moldura { position: relative; overflow: hidden; border-radius: 12px; background: #f3ede4; cursor: grab; touch-action: none; user-select: none; }
    .moldura:active { cursor: grabbing; }
    .moldura img { position: absolute; top: 0; left: 0; max-width: none; height: auto; pointer-events: none; }
    .erro { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; margin: 0; padding: 16px; color: #5c1616; font-size: 14px; text-align: center; }
    .zoom { display: flex; align-items: center; gap: 12px; font-size: 14px; color: #6b6b6b; }
    .zoom span { width: 116px; flex: none; }
    .zoom input { flex: 1; accent-color: var(--vinho, #5c1616); }

    .celular { flex: none; width: 216px; height: 440px; box-sizing: border-box; padding: 10px; border-radius: 32px; background: #1f1f1f; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.2); }
    .tela { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 24px; background: #fff; }
    .inicio .topo { display: flex; justify-content: center; padding: 8px 0; background: #5c1616; }
    .inicio .topo img { width: 52px; }
    .inicio .conteudo { padding: 8px 10px; }
    .ola { margin: 0; font-family: var(--fonte-titulo); font-size: 15px; }
    .pergunta { margin: 0 0 6px; font-size: 9px; color: #6b6b6b; }
    .foto-carrossel { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 6px; }
    .pontos { display: flex; justify-content: center; gap: 3px; margin: 5px 0 6px; }
    .pontos span { width: 3px; height: 3px; border-radius: 50%; background: #d9d0c2; }
    .pontos .atual { width: 9px; border-radius: 2px; background: #5c1616; }
    .secao { margin: 6px 0 4px; padding-top: 5px; border-top: 1px solid #ece6da; font-family: var(--fonte-titulo); font-size: 11px; }
    .linha { display: flex; justify-content: space-between; padding: 5px 0; }
    .linha span { width: 70px; height: 6px; border-radius: 3px; background: #e4ddd2; }
    .linha b { width: 40px; height: 6px; border-radius: 3px; background: #e8c4c5; }

    .acoes { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; }
    .botao { height: 48px; padding: 0 24px; border: none; border-radius: 10px; background: var(--vinho, #5c1616); color: #fff; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; }
    .botao:disabled { opacity: 0.6; cursor: default; }
    .botao.secundario { border: 1px solid #d9d0c2; background: #fff; color: #2a2a2a; }
    @media (max-width: 520px) {
      .janela { padding: 18px 16px; }
    }

    /* No celular: ajusta direto na tela, como um papel de parede, sem a prévia ao lado. */
    .sobreposicao { position: absolute; inset: 0; background: transparent; pointer-events: none; }
    .fundo:has(.cheia) { padding: 0; background: #111; }
    .janela.cheia { display: flex; flex-direction: column; width: 100vw; height: 100dvh; max-height: none; padding: 0; border-radius: 0; background: #111; color: #fff; }
    .cheia h2, .cheia .dica { display: none; }
    .cheia .acoes { order: -1; justify-content: space-between; margin: 0; padding: 10px 12px; }
    .cheia .acoes .botao { height: 40px; padding: 0 18px; font-size: 15px; }
    .cheia .acoes .botao.secundario { border-color: transparent; background: transparent; color: #fff; }
    .cheia .corpo { flex: 1; align-items: center; gap: 0; }
    .cheia .editor { align-items: center; gap: 16px; width: 100%; padding: 0 16px 16px; box-sizing: border-box; }
    .cheia .moldura { border-radius: 10px; }
    .cheia .zoom, .cheia app-controles-logo { width: 100%; color: #ddd; }
    .cheia app-controles-logo { --cor-controle: #ddd; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorFotoComponent {
  readonly arquivo = input.required<File>();
  readonly local = input.required<LocalFoto>();
  readonly salvando = input(false);
  readonly salvar = output<{ imagem: string; logo?: AjusteLogo }>();
  readonly cancelar = output<void>();

  protected readonly zoomMaximo = ZOOM_MAXIMO;
  protected readonly url = signal<string | null>(null);
  protected readonly previa = signal<string | null>(null);
  protected readonly enquadramento = signal<Enquadramento>({ x: 0, y: 0, zoom: 1 });
  protected readonly pronta = signal(false);
  protected readonly erro = signal(false);
  protected readonly logo = signal<AjusteLogo>(LOGO_PADRAO);
  protected readonly formato = computed(() => FORMATOS[this.local()]);
  /** No celular o editor ocupa a tela toda e a moldura já mostra o resultado final. */
  protected readonly telaCheia = signal(typeof window !== 'undefined' && window.matchMedia?.('(max-width: 600px)').matches === true);
  protected readonly moldura = computed(() => {
    const base = MOLDURAS[this.local()];
    if (this.telaCheia()) {
      // Espaço livre: tela menos a barra de cima e os controles de baixo.
      const controles = this.local() === 'ABERTURA' ? 150 : 60;
      const largura = Math.min(window.innerWidth - 32, ((window.innerHeight - 60 - controles - 24) * base.largura) / base.altura);
      return { largura: Math.round(largura), altura: Math.round((largura * base.altura) / base.largura) };
    }
    const espaco = Math.min(base.largura, (typeof window === 'undefined' ? 9999 : window.innerWidth) - 64);
    return { largura: espaco, altura: Math.round((espaco * base.altura) / base.largura) };
  });
  protected readonly larguraExibida = computed(() => {
    const foto = this.foto();
    if (!foto) {
      return 0;
    }
    const m = this.medidas(foto);
    return foto.naturalWidth * Math.max(m.larguraMoldura / m.larguraFoto, m.alturaMoldura / m.alturaFoto) * this.enquadramento().zoom;
  });

  private readonly foto = signal<HTMLImageElement | null>(null);
  private arrasto: { x: number; y: number; inicio: Enquadramento } | null = null;
  private quadroPrevia = 0;

  constructor() {
    effect((limpar) => {
      const endereco = URL.createObjectURL(this.arquivo());
      this.url.set(endereco);
      limpar(() => URL.revokeObjectURL(endereco));
    });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.quadroPrevia));
  }

  protected aoCarregar(evento: Event): void {
    const imagem = evento.target as HTMLImageElement;
    this.foto.set(imagem);
    this.enquadramento.set(centralizado(this.medidas(imagem)));
    this.pronta.set(true);
    this.atualizarPrevia();
  }

  protected comecarArrasto(evento: PointerEvent): void {
    (evento.currentTarget as HTMLElement).setPointerCapture(evento.pointerId);
    this.arrasto = { x: evento.clientX, y: evento.clientY, inicio: this.enquadramento() };
  }

  protected arrastar(evento: PointerEvent): void {
    const foto = this.foto();
    if (!this.arrasto || !foto) {
      return;
    }
    const { inicio } = this.arrasto;
    this.mover(
      limitar(
        { zoom: inicio.zoom, x: inicio.x + evento.clientX - this.arrasto.x, y: inicio.y + evento.clientY - this.arrasto.y },
        this.medidas(foto),
      ),
    );
  }

  protected terminarArrasto(): void {
    this.arrasto = null;
  }

  protected mudarZoom(evento: Event): void {
    this.zoomPara(Number((evento.target as HTMLInputElement).value));
  }

  protected rolar(evento: WheelEvent): void {
    evento.preventDefault();
    this.zoomPara(this.enquadramento().zoom - evento.deltaY * 0.002);
  }

  protected confirmar(): void {
    const { largura, altura } = this.formato();
    const imagem = this.recortar(largura, altura, 0.85);
    if (imagem) {
      this.salvar.emit({ imagem, logo: this.local() === 'ABERTURA' ? this.logo() : undefined });
    }
  }

  private zoomPara(zoom: number): void {
    const foto = this.foto();
    if (foto) {
      this.mover(comZoom(this.enquadramento(), Math.min(ZOOM_MAXIMO, Math.max(1, zoom)), this.medidas(foto)));
    }
  }

  private mover(enquadramento: Enquadramento): void {
    this.enquadramento.set(enquadramento);
    this.atualizarPrevia();
  }

  private atualizarPrevia(): void {
    cancelAnimationFrame(this.quadroPrevia);
    this.quadroPrevia = requestAnimationFrame(() => {
      const { largura, altura } = this.formato();
      this.previa.set(this.recortar(Math.round(largura / 3), Math.round(altura / 3), 0.7));
    });
  }

  /** Desenha só a parte enquadrada no tamanho pedido. WebP quando o navegador gera; senão, JPG. */
  private recortar(largura: number, altura: number, qualidade: number): string | null {
    const foto = this.foto();
    if (!foto) {
      return null;
    }
    const tela = document.createElement('canvas');
    tela.width = largura;
    tela.height = altura;
    const contexto = tela.getContext('2d');
    if (!contexto) {
      return null;
    }
    contexto.imageSmoothingQuality = 'high';
    const [x, y, l, a] = areaDaFoto(this.enquadramento(), this.medidas(foto));
    contexto.drawImage(foto, x, y, l, a, 0, 0, largura, altura);
    const webp = tela.toDataURL('image/webp', qualidade);
    return webp.startsWith('data:image/webp') ? webp : tela.toDataURL('image/jpeg', qualidade);
  }

  private medidas(foto: HTMLImageElement): Medidas {
    const moldura = this.moldura();
    return {
      larguraFoto: foto.naturalWidth,
      alturaFoto: foto.naturalHeight,
      larguraMoldura: moldura.largura,
      alturaMoldura: moldura.altura,
    };
  }
}
