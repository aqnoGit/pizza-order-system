import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight, lucideImagePlus, lucideImageUp, lucideLightbulb, lucideSlidersHorizontal, lucideTrash2 } from '@ng-icons/lucide';
import {
  AjusteLogo,
  FotoVitrine,
  FotosVitrineService,
  LocalFoto,
  ajusteDaFoto,
} from '../../../core/vitrine/fotos-vitrine.service';
import { TelaAberturaComponent } from '../../../shared/tela-abertura/tela-abertura.component';
import { ControlesLogoComponent } from './controles-logo.component';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { EditorFotoComponent } from './editor-foto.component';

const MAXIMO_CARROSSEL = 10;
const TIPOS_ACEITOS = 'image/jpeg,image/png,image/webp';

/** Admin › Delivery › Fotos: carrossel do Início e foto da tela de abertura. */
@Component({
  selector: 'app-fotos-delivery',
  host: { '[class.embutido]': 'embutido()' },
  imports: [CabecalhoPaginaComponent, ControlesLogoComponent, EditorFotoComponent, ModalComponent, NgIcon, TelaAberturaComponent],
  viewProviders: [provideIcons({ lucideChevronLeft, lucideChevronRight, lucideImagePlus, lucideImageUp, lucideLightbulb, lucideSlidersHorizontal, lucideTrash2 })],
  template: `
    @if (!embutido()) {
      <app-cabecalho-pagina titulo="Gerenciador de imagens" subtitulo="Imagens que aparecem no app de delivery." />
    }

    <div class="area">
      <section class="bloco bloco-carrossel">
        <div class="titulo-bloco">
          <div>
            <h2>Carrossel <span class="contagem">{{ servico.carrossel().length }}/{{ maximo }}</span></h2>
            <p>Fotos para gerar desejo ao cliente.</p>
          </div>
        </div>
        <div class="galeria">
          @for (foto of servico.carrossel(); track foto.id; let i = $index, ultimo = $last) {
            <figure class="miniatura carrossel">
              <img [src]="servico.url(foto.id)" alt="" loading="lazy" />
              <span class="posicao">{{ (i + 1).toString().padStart(2, '0') }}</span>
              <!-- Ações aparecem só ao passar o mouse (no toque ficam sempre visíveis). -->
              <figcaption class="barra-acoes">
                <span class="ordem">
                  <button type="button" aria-label="Mover para a esquerda" [disabled]="i === 0" (click)="mover(i, -1)">
                    <ng-icon name="lucideChevronLeft" />
                  </button>
                  <button type="button" aria-label="Mover para a direita" [disabled]="ultimo" (click)="mover(i, 1)">
                    <ng-icon name="lucideChevronRight" />
                  </button>
                </span>
                <button type="button" class="apagar" aria-label="Remover foto" (click)="fotoRemovendo.set(foto)">
                  <ng-icon name="lucideTrash2" />
                </button>
              </figcaption>
            </figure>
          }
          @if (servico.carrossel().length < maximo) {
            <button type="button" class="adicionar carrossel" (click)="escolher('CARROSSEL', seletor)">
              <ng-icon name="lucideImagePlus" />
              <strong>Adicionar foto</strong>
              <small>Até {{ maximo }} imagens</small>
            </button>
          }
        </div>
        @if (!servico.carrossel().length) {
          <p class="vazio">Sem fotos, o carrossel não aparece no Início.</p>
        }
        <p class="dica">
          <ng-icon name="lucideLightbulb" />
          <span><strong>Dica:</strong> prefira fotos horizontais, bem iluminadas e sem textos sobre a imagem.</span>
        </p>
      </section>

      <section class="bloco bloco-abertura">
        <div class="titulo-bloco">
          <div>
            <h2>Tela de abertura</h2>
            <p>Imagem de início enquanto o cardápio carrega.</p>
          </div>
        </div>
        @if (servico.abertura(); as foto) {
          <div class="abertura-conteudo">
            <figure class="miniatura abertura celular-moldura">
              <app-tela-abertura
                class="tela-miniatura"
                [imagem]="servico.url(foto.id)"
                [logoLargura]="ajusteDe(foto).largura"
                [logoTopo]="ajusteDe(foto).topo"
              />
            </figure>
            <div class="acoes-abertura">
              <button type="button" class="acao" (click)="abrirAjuste(foto)">
                <ng-icon name="lucideSlidersHorizontal" /> Ajustar logo
              </button>
              <button type="button" class="acao" (click)="escolher('ABERTURA', seletor)">
                <ng-icon name="lucideImageUp" /> Trocar foto
              </button>
              <button type="button" class="acao apagar so-icone" aria-label="Remover foto" title="Remover foto" (click)="fotoRemovendo.set(foto)">
                <ng-icon name="lucideTrash2" />
              </button>
            </div>
          </div>
        } @else {
          <button type="button" class="adicionar abertura" (click)="escolher('ABERTURA', seletor)">
            <ng-icon name="lucideImagePlus" />
            <strong>Adicionar foto</strong>
            <small>Vertical, 9:16</small>
          </button>
        }
        @if (!servico.abertura()) {
          <p class="vazio">Sem ela, o site abre direto no cardápio.</p>
        }
      </section>
    </div>
    @if (!embutido()) {
      <div class="espaco-final" aria-hidden="true"></div>
    }

    <input #seletor type="file" hidden [accept]="tiposAceitos" (change)="aoEscolher($event)" />

    @if (arquivo(); as arquivo) {
      <app-editor-foto
        [arquivo]="arquivo"
        [local]="localEscolhido()"
        [salvando]="salvando()"
        (salvar)="salvar($event)"
        (cancelar)="fecharEditor()"
      />
    }

    @if (ajustando(); as foto) {
      <app-modal titulo="Ajustar logo" (fechar)="ajustando.set(null)">
        <div class="ajuste">
          <div class="celular">
            <app-tela-abertura [imagem]="servico.url(foto.id)" [logoLargura]="ajuste().largura" [logoTopo]="ajuste().topo" />
          </div>
          <app-controles-logo [ajuste]="ajuste()" (alterado)="ajuste.set($event)" />
        </div>
        <div class="acoes-modal">
          <button type="button" class="botao secundario" (click)="ajustando.set(null)">Cancelar</button>
          <button type="button" class="botao" (click)="salvarAjuste(foto)">Salvar</button>
        </div>
      </app-modal>
    }

    @if (fotoRemovendo(); as foto) {
      <app-modal titulo="Remover esta foto?" [aviso]="true" (fechar)="fotoRemovendo.set(null)">
        <div class="acoes-modal">
          <button type="button" class="botao secundario" (click)="fotoRemovendo.set(null)">Voltar</button>
          <button type="button" class="botao" (click)="remover(foto)">Remover</button>
        </div>
      </app-modal>
    }
  `,
  styles: `
    /* Mesma altura das outras telas da gestão (como o cardápio): sem rolagem própria, blocos até o fim da tela. */
    :host { display: flex; flex-direction: column; flex: 1; min-height: 0; width: 100%; box-sizing: border-box; }
    /* Carrossel e tela de abertura lado a lado, com a mesma altura; em telas estreitas um embaixo do outro. */
    .area { flex: 1 0 auto; display: flex; flex-wrap: wrap; align-items: stretch; gap: 20px; padding: 0 32px; }
    .espaco-final { flex: none; height: 32px; }
    /* Dentro de Configurações do delivery: só a altura do conteúdo. */
    :host(.embutido) { flex: none; }
    :host(.embutido) .area { flex: none; }
    .bloco { display: flex; flex-direction: column; min-height: 0; padding: 24px; box-sizing: border-box; border: 1px solid #e5ddd3; border-radius: 14px; background: #fff; }
    .bloco-carrossel { flex: 1 1 560px; min-width: 0; }
    .bloco-abertura { flex: 0 1 340px; }
    .titulo-bloco { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; }
    h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: 20px; }
    .titulo-bloco p { margin: 0; color: #6b6259; font-size: 14px; }
    .contagem { padding: 2px 8px; border: 1px solid #e5ddd3; border-radius: 999px; background: var(--creme, #f6f1ea); color: #6b6259; font-size: 12px; font-weight: 600; letter-spacing: 0; }

    /* Carrossel: 3 fotos por linha, em 4:3. */
    .galeria { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .miniatura { position: relative; margin: 0; overflow: hidden; border-radius: 10px; background: #f3ede4; }
    .miniatura > img:first-child { display: block; width: 100%; height: 100%; object-fit: cover; }
    .miniatura.carrossel { aspect-ratio: 4 / 3; }
    .posicao { position: absolute; top: 8px; left: 8px; padding: 2px 7px; border-radius: 6px; background: rgba(255, 255, 255, 0.9); color: #2a2a2a; font-size: 11.5px; font-weight: 700; letter-spacing: 0.04em; }
    .barra-acoes { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; align-items: center; padding: 6px 8px; background: rgba(28, 14, 14, 0.62); backdrop-filter: blur(4px); opacity: 0; transform: translateY(6px); transition: opacity 0.18s ease, transform 0.18s ease; }
    .miniatura:hover .barra-acoes, .miniatura:focus-within .barra-acoes { opacity: 1; transform: none; }
    @media (hover: none) { .barra-acoes { opacity: 1; transform: none; } }
    .ordem { display: flex; gap: 2px; }
    .barra-acoes button { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border: none; border-radius: 7px; background: transparent; color: #fff; font-size: 17px; cursor: pointer; }
    .barra-acoes button:hover:not(:disabled) { background: rgba(255, 255, 255, 0.16); }
    .barra-acoes button:disabled { opacity: 0.3; cursor: default; }
    .barra-acoes .apagar:hover { color: #ffb3b3; }

    .adicionar { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; box-sizing: border-box; border: 1px solid #dfd5c9; border-radius: 10px; background: var(--creme, #f6f1ea); color: #6b6259; font: inherit; cursor: pointer; transition: border-color 0.15s ease, background-color 0.15s ease; }
    .adicionar ng-icon { margin-bottom: 4px; color: var(--vinho, #5c1616); font-size: 22px; }
    .adicionar strong { color: var(--vinho, #5c1616); font-size: 14px; font-weight: 600; }
    .adicionar small { font-size: 12px; }
    .adicionar:hover { border-color: #c9bba9; background: #f1eadf; }
    .adicionar.carrossel { aspect-ratio: 4 / 3; }
    .adicionar.abertura { align-self: center; width: 180px; aspect-ratio: 9 / 16; }

    .vazio { margin: 12px 0 0; color: #8a8178; font-size: 14px; }
    /* Faixa de dicas no pé do carrossel: ocupa o espaço que sobraria vazio. */
    .dica { display: flex; align-items: center; gap: 10px; margin: auto 0 0; padding: 12px 14px; border: 1px solid #e5ddd3; border-radius: 10px; background: var(--creme, #f6f1ea); color: #5f574c; font-size: 13px; }
    .bloco-carrossel .galeria { margin-bottom: 20px; }
    .dica ng-icon { flex: none; color: var(--vinho, #5c1616); font-size: 18px; }
    .dica strong { color: var(--vinho, #5c1616); }

    /* Tela de abertura: prévia dentro de uma moldura de celular. */
    .abertura-conteudo { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 18px; }
    .celular-moldura { flex: 1 1 0; min-height: 260px; max-height: 560px; aspect-ratio: 9 / 16; padding: 8px; box-sizing: border-box; border-radius: 34px; background: #1d1717; box-shadow: 0 18px 40px rgba(60, 30, 20, 0.18), 0 2px 6px rgba(0, 0, 0, 0.12); }
    .celular-moldura .tela-miniatura { display: block; width: 100%; height: 100%; overflow: hidden; border-radius: 27px; }
    .acoes-abertura { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; width: 100%; max-width: 320px; }
    .acao { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 38px; padding: 0 12px; border: 1px solid #dfd5c9; border-radius: 9px; background: #fff; color: #2a2a2a; font: inherit; font-size: 13.5px; font-weight: 600; white-space: nowrap; cursor: pointer; }
    .acao:hover { border-color: #c9bba9; background: var(--creme, #f6f1ea); }
    .acao.apagar { color: var(--vinho, #5c1616); }
    .acao.so-icone { width: 38px; padding: 0; font-size: 16px; }

    .ajuste { display: flex; flex-wrap: wrap; gap: 24px; align-items: center; justify-content: center; }
    .ajuste .celular { flex: none; width: 196px; height: 400px; box-sizing: border-box; padding: 9px; border-radius: 30px; background: #1f1f1f; }
    .ajuste .celular app-tela-abertura { width: 100%; height: 100%; border-radius: 22px; }
    .ajuste app-controles-logo { width: 260px; }
    @media (max-width: 600px) {
      /* No celular a própria tela já é a prévia: sem a moldura de aparelho. */
      .ajuste { gap: 16px; }
      .ajuste .celular { width: min(100%, calc((100dvh - 330px) * 9 / 16)); height: auto; aspect-ratio: 9 / 16; padding: 0; border-radius: 12px; background: none; }
      .ajuste .celular app-tela-abertura { border-radius: 12px; }
      .ajuste app-controles-logo { width: 100%; }
    }
    .acoes-modal { display: flex; gap: 12px; margin-top: 16px; }
    .acoes-modal .botao { flex: 1; height: 48px; border: none; border-radius: 10px; background: var(--vinho, #5c1616); color: #fff; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; }
    .acoes-modal .secundario { border: 1px solid #d9d0c2; background: #fff; color: #2a2a2a; }
    @media (max-width: 767px) {
      .area { flex: none; padding: 0 16px; }
      .espaco-final { height: 24px; }
      .bloco { padding: 18px; }
      .galeria { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .celular-moldura { flex: none; width: 200px; min-height: 0; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FotosDeliveryComponent {
  /** Dentro de Configurações do delivery: sem o cabeçalho da página. */
  readonly embutido = input(false);
  protected readonly servico = inject(FotosVitrineService);
  private readonly snackbar = inject(SnackbarService);

  protected readonly maximo = MAXIMO_CARROSSEL;
  protected readonly tiposAceitos = TIPOS_ACEITOS;
  protected readonly arquivo = signal<File | null>(null);
  protected readonly localEscolhido = signal<LocalFoto>('CARROSSEL');
  protected readonly salvando = signal(false);
  protected readonly fotoRemovendo = signal<FotoVitrine | null>(null);
  protected readonly ajustando = signal<FotoVitrine | null>(null);
  protected readonly ajuste = signal<AjusteLogo>(ajusteDaFoto(null));
  protected readonly ajusteDe = ajusteDaFoto;

  constructor() {
    this.servico.carregar();
  }

  protected escolher(local: LocalFoto, seletor: HTMLInputElement): void {
    this.localEscolhido.set(local);
    seletor.value = '';
    seletor.click();
  }

  protected aoEscolher(evento: Event): void {
    const arquivo = (evento.target as HTMLInputElement).files?.[0];
    if (!arquivo) {
      return;
    }
    if (!TIPOS_ACEITOS.split(',').includes(arquivo.type)) {
      this.snackbar.mostrar('Escolha uma foto em JPG, PNG ou WebP.');
      return;
    }
    this.arquivo.set(arquivo);
  }

  protected fecharEditor(): void {
    if (!this.salvando()) {
      this.arquivo.set(null);
    }
  }

  protected abrirAjuste(foto: FotoVitrine): void {
    this.ajuste.set(ajusteDaFoto(foto));
    this.ajustando.set(foto);
  }

  protected salvarAjuste(foto: FotoVitrine): void {
    this.servico.ajustarLogo(foto.id, this.ajuste()).subscribe({
      next: () => {
        this.ajustando.set(null);
        this.snackbar.mostrar('Logo ajustada.');
      },
      error: () => this.snackbar.mostrar('Não foi possível salvar o ajuste. Tente de novo.'),
    });
  }

  protected salvar({ imagem, logo }: { imagem: string; logo?: AjusteLogo }): void {
    this.salvando.set(true);
    this.servico.adicionar(this.localEscolhido(), imagem, logo).subscribe({
      next: () => {
        this.salvando.set(false);
        this.arquivo.set(null);
        this.snackbar.mostrar('Foto salva.');
      },
      error: (erro: HttpErrorResponse) => {
        this.salvando.set(false);
        this.snackbar.mostrar(erro.error?.mensagem ?? 'Não foi possível salvar a foto. Tente de novo.');
      },
    });
  }

  protected mover(indice: number, direcao: -1 | 1): void {
    const ids = this.servico.carrossel().map((foto) => foto.id);
    [ids[indice], ids[indice + direcao]] = [ids[indice + direcao], ids[indice]];
    this.servico.ordenar(ids).subscribe({
      error: () => this.snackbar.mostrar('Não foi possível mudar a ordem. Tente de novo.'),
    });
  }

  protected remover(foto: FotoVitrine): void {
    this.fotoRemovendo.set(null);
    this.servico.remover(foto.id).subscribe({
      next: () => this.snackbar.mostrar('Foto removida.'),
      error: () => this.snackbar.mostrar('Não foi possível remover a foto. Tente de novo.'),
    });
  }
}
