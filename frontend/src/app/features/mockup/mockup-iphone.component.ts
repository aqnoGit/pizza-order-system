import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Mockup temporário: mostra a tela do garçom dentro de um iPhone 17 Pro (402 × 874). Pode ser apagado. */
@Component({
  selector: 'app-mockup-iphone',
  template: `
    <div class="fundo">
      <div class="aparelho">
        <div class="tela">
          <div class="ilha"></div>
          <iframe src="/garcom" title="Tela do garçom" (load)="esconderBarra($event)"></iframe>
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
  /** Como num celular: a rolagem continua por toque, mas a barra de rolagem não aparece. */
  protected esconderBarra(evento: Event): void {
    const documento = (evento.target as HTMLIFrameElement).contentDocument;
    if (!documento) {
      return;
    }
    const estilo = documento.createElement('style');
    estilo.textContent = 'html, body { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }';
    documento.head.appendChild(estilo);
  }
}
