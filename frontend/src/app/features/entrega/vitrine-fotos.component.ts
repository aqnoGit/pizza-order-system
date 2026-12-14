import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FotosVitrineService } from '../../core/vitrine/fotos-vitrine.service';


const INTERVALO_MS = 4000;

/** Fotos do admin (Delivery › Fotos) no topo do Início: passam sozinhas e também dá para arrastar. */
@Component({
  selector: 'app-vitrine-fotos',
  host: { '[class.vazia]': 'fotos().length === 0' },
  template: `
    <div class="trilho" #trilho (scroll)="aoRolar()" (pointerdown)="pausar()" (touchstart)="pausar()">
      @for (foto of fotos(); track foto.id; let i = $index) {
        <img
          class="foto"
          [src]="servico.url(foto.id)"
          alt="Foto de pizza do Pede Pizza"
          width="960"
          height="720"
          [attr.loading]="i === 0 ? 'eager' : 'lazy'"
          [attr.fetchpriority]="i === 0 ? 'high' : null"
          decoding="async"
        />
      }
    </div>
    <div class="pontos" aria-hidden="true">
      @for (foto of fotos(); track foto.id; let i = $index) {
        <span class="ponto" [class.atual]="i === atual()"></span>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      flex: none;
      margin-bottom: 20px;
    }
    .trilho {
      display: flex;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
      border-radius: 16px;
    }
    .trilho::-webkit-scrollbar {
      display: none;
    }
    .foto {
      flex: 0 0 100%;
      width: 100%;
      height: auto;
      aspect-ratio: 4 / 3;
      max-height: 320px;
      object-fit: cover;
      scroll-snap-align: start;
      background: #f3ede4;
    }
    .pontos {
      display: flex;
      justify-content: center;
      gap: 6px;
      margin-top: 10px;
    }
    .ponto {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #d9d0c2;
      transition: width 0.2s, background 0.2s;
    }
    .ponto.atual {
      width: 18px;
      border-radius: 3px;
      background: var(--cor-marca, #5c1616);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VitrineFotosComponent {
  protected readonly servico = inject(FotosVitrineService);
  protected readonly fotos = this.servico.carrossel;
  protected readonly atual = signal(0);

  private readonly trilho = viewChild.required<ElementRef<HTMLElement>>('trilho');
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    afterNextRender(() => {
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        this.timer = setInterval(() => this.avancar(), INTERVALO_MS);
      }
    });
    inject(DestroyRef).onDestroy(() => this.pausar());
  }

  protected aoRolar(): void {
    const elemento = this.trilho().nativeElement;
    this.atual.set(Math.round(elemento.scrollLeft / Math.max(elemento.clientWidth, 1)));
  }

  /** Quando a pessoa mexe nas fotos, para de passar sozinho. */
  protected pausar(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private avancar(): void {
    const elemento = this.trilho().nativeElement;
    if (document.hidden || elemento.getBoundingClientRect().bottom < 0) {
      return;
    }
    const total = this.fotos().length;
    if (total < 2) {
      return;
    }
    const proxima = (this.atual() + 1) % total;
    elemento.scrollTo({ left: proxima * elemento.clientWidth, behavior: 'smooth' });
  }
}
