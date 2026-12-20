import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { FotosVitrineService, ajusteDaFoto } from '../../core/vitrine/fotos-vitrine.service';
import { TelaAberturaComponent } from '../../shared/tela-abertura/tela-abertura.component';
import { EntregaService } from './entrega.service';

/** Tempo mínimo na tela: a foto fica pelo menos 5 s, mesmo que o cardápio carregue antes. */
const MINIMO_MS = 5000;
/** Mesmo que a API não responda, a abertura sai depois disso (o servidor pode levar quase 1 min para acordar). */
const MAXIMO_MS = 60000;
const SAIDA_MS = 400;

/**
 * Foto de abertura em tela cheia, com a logo, enquanto a API acorda e o cardápio carrega.
 * A partir da segunda visita usa a cópia guardada no aparelho e aparece na hora. Na primeira,
 * mostra a cor e a logo da marca até a API responder e então troca para a foto do servidor.
 */
@Component({
  selector: 'app-abertura-entrega',
  imports: [TelaAberturaComponent],
  template: `
    @if (visivel()) {
      <app-tela-abertura
        class="abertura"
        [class.saindo]="saindo()"
        [imagem]="imagem()"
        [logoLargura]="logo().largura"
        [logoTopo]="logo().topo"
        [carregando]="true"
        (click)="fechar()"
        aria-hidden="true"
      />
    }
  `,
  styles: `
    .abertura { position: fixed; inset: 0; z-index: 100; transition: opacity ${SAIDA_MS}ms ease; }
    .abertura.saindo { opacity: 0; pointer-events: none; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AberturaEntregaComponent {
  private readonly fotos = inject(FotosVitrineService);
  private readonly entrega = inject(EntregaService);

  /** Cópia do aparelho (aparece na hora); sem ela, a foto vem do servidor quando a API responde. */
  private readonly guardada = this.fotos.aberturaGuardada();
  protected readonly imagem = computed(() => {
    if (this.guardada) {
      return this.guardada.imagem;
    }
    const foto = this.fotos.abertura();
    return foto ? this.fotos.url(foto.id) : null;
  });
  protected readonly logo = computed(() => this.guardada?.logo ?? ajusteDaFoto(this.fotos.abertura()));
  protected readonly visivel = signal(true);
  protected readonly saindo = signal(false);
  private readonly tempoMinimo = signal(false);

  constructor() {
    const timers: ReturnType<typeof setTimeout>[] = [setTimeout(() => this.fechar(), MAXIMO_MS)];
    inject(DestroyRef).onDestroy(() => timers.forEach(clearTimeout));
    // A abertura não depende de a página aberta pedir o cardápio: pede ela mesma.
    if (this.entrega.linhas().length === 0) {
      this.entrega.carregarCardapio();
    }
    let contando = false;
    effect(() => {
      // Os 5 s contam a partir de quando a foto aparece.
      if (this.imagem() && !contando) {
        contando = true;
        timers.push(setTimeout(() => this.tempoMinimo.set(true), MINIMO_MS));
      }
      const apiRespondeu = this.fotos.carregadas();
      // Pronto de verdade: o cardápio chegou (ou deu erro, e a página mostra "Tentar de novo").
      const cardapioPronto = this.entrega.linhas().length > 0 || this.entrega.erroCardapio();
      const semFoto = apiRespondeu && !this.imagem();
      if (apiRespondeu && cardapioPronto && (this.tempoMinimo() || semFoto)) {
        this.fechar();
      }
    });
  }

  protected fechar(): void {
    if (this.saindo()) {
      return;
    }
    this.saindo.set(true);
    setTimeout(() => this.visivel.set(false), SAIDA_MS);
  }
}
