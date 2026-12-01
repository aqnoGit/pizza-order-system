import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-mockup-iphone',
  template: `
    <div class="fundo">
      <div class="aparelho">
        <div class="tela">
          <div class="ilha"></div>
          <iframe [src]="urlTela" [attr.title]="titulo" (load)="esconderBarra($event)"></iframe>
        </div>
      </div>
    </div>
  `,
  styles: `
    .fundo { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #2b2b2e; }
    .aparelho { position: relative; width: 430px; height: 896px; padding: 11px; box-sizing: border-box; border-radius: 66px; background: linear-gradient(145deg, #3a3a3e, #17171a); box-shadow: 0 30px 60px rgba(0,0,0,.45), inset 0 0 0 2px #55555a; }
    .tela { position: relative; width: 408px; height: 874px; border-radius: 56px; overflow: hidden; background: #000; }
    iframe { display: block; width: 402px; height: 874px; border: 0; }
    .ilha { position: absolute; top: 11px; left: 50%; transform: translateX(-50%); width: 124px; height: 36px; border-radius: 20px; background: #000; z-index: 2; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MockupIphoneComponent {

  private readonly sanitizador = inject(DomSanitizer);
  private readonly rota = inject(ActivatedRoute);

  /** Telas que podem aparecer no mockup: ?tela=garcom (padrão) ou ?tela=entrega. */
  private static readonly TELAS: Record<string, { caminho: string; titulo: string }> = {
    garcom: { caminho: '/garcom', titulo: 'Tela do garçom' },
    entrega: { caminho: '/entrega', titulo: 'Delivery do cliente' },
  };

  protected readonly titulo = this.escolherTela().titulo;
  protected readonly urlTela: SafeResourceUrl = this.sanitizador.bypassSecurityTrustResourceUrl(this.escolherTela().caminho);

  protected esconderBarra(evento: Event): void {
    const documento = (evento.target as HTMLIFrameElement).contentDocument;
    if (!documento) {
      return;
    }
    const estilo = documento.createElement('style');
    estilo.textContent = 'html, body { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }';
    documento.head.appendChild(estilo);
  }

  private escolherTela(): { caminho: string; titulo: string } {
    const escolhida = this.rota.snapshot.queryParamMap.get('tela') ?? 'garcom';
    return MockupIphoneComponent.TELAS[escolhida] ?? MockupIphoneComponent.TELAS['garcom'];
  }
}
