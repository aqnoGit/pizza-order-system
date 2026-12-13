import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight, lucideImagePlus, lucideImageUp, lucideSlidersHorizontal, lucideTrash2 } from '@ng-icons/lucide';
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
  imports: [CabecalhoPaginaComponent, ControlesLogoComponent, EditorFotoComponent, ModalComponent, NgIcon, TelaAberturaComponent],
  viewProviders: [provideIcons({ lucideChevronLeft, lucideChevronRight, lucideImagePlus, lucideImageUp, lucideSlidersHorizontal, lucideTrash2 })],
  template: `
    <app-cabecalho-pagina titulo="Gerenciador de fotos" subtitulo="Fotos que aparecem no app de delivery para gerar desejo ao cliente." />

    <div class="area">
      <section class="bloco bloco-carrossel">
        <div class="titulo-bloco">
          <div>
            <h2>Carrossel <span class="contagem">{{ servico.carrossel().length }}/{{ maximo }}</span></h2>
            <p>Até {{ maximo }} fotos, seguindo a ordem escolhida abaixo.</p>
          </div>
        </div>
        <div class="galeria">
          @for (foto of servico.carrossel(); track foto.id; let i = $index, ultimo = $last) {
            <figure class="miniatura carrossel">
              <img [src]="servico.url(foto.id)" alt="" loading="lazy" />
              <figcaption>
                <span class="posicao">{{ i + 1 }}</span>
                <span class="botoes">
                  <button type="button" aria-label="Mover para a esquerda" [class.oculto]="i === 0" [disabled]="i === 0" (click)="mover(i, -1)">
                    <ng-icon name="lucideChevronLeft" />
                  </button>
                  <button type="button" aria-label="Mover para a direita" [class.oculto]="ultimo" [disabled]="ultimo" (click)="mover(i, 1)">
                    <ng-icon name="lucideChevronRight" />
                  </button>
                  <button type="button" class="apagar" aria-label="Remover foto" (click)="fotoRemovendo.set(foto)">
                    <ng-icon name="lucideTrash2" />
                  </button>
                </span>
              </figcaption>
            </figure>
          }
          @if (servico.carrossel().length < maximo) {
            <button type="button" class="adicionar carrossel" (click)="escolher('CARROSSEL', seletor)">
              <ng-icon name="lucideImagePlus" />
              <span>Adicionar foto</span>
            </button>
          }
        </div>
        @if (!servico.carrossel().length) {
          <p class="vazio">Sem fotos, o carrossel não aparece no Início.</p>
        }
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
            <figure class="miniatura abertura">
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
            <span>Adicionar foto</span>
          </button>
        }
        @if (!servico.abertura()) {
          <p class="vazio">Sem ela, o site abre direto no cardápio.</p>
        }
      </section>
    </div>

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
    :host { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow-y: auto; }
    /* Carrossel e tela de abertura lado a lado; em telas estreitas um embaixo do outro. */
    /* Os cartões ocupam a altura que sobra na tela, como nas outras páginas do admin. */
    .area { flex: 1; display: flex; flex-wrap: wrap; align-items: stretch; align-content: stretch; gap: 20px; padding: 0 32px 32px; }
    .bloco-carrossel { flex: 1 1 520px; min-width: 0; }
    .bloco-abertura { flex: 0 1 340px; display: flex; flex-direction: column; min-height: 0; }
    /* Carrossel: até 5 colunas que crescem com a tela (nunca menores que 170px). */
    .bloco-carrossel .galeria { display: grid; grid-template-columns: repeat(auto-fill, minmax(max(170px, calc((100% - 48px) / 5)), 1fr)); gap: 12px; }
    .bloco-carrossel .miniatura.carrossel, .bloco-carrossel .adicionar.carrossel { width: 100%; }
    /* Tela de abertura: a prévia usa a altura do cartão e as ações ficam embaixo. */
    .abertura-conteudo { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .abertura-conteudo .miniatura.abertura { flex: 1 1 auto; min-height: 240px; max-height: 560px; width: auto; aspect-ratio: 9 / 16; }
    .acoes-abertura { display: flex; justify-content: center; gap: 8px; }
    .acao { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border: 1px solid #d9d0c2; border-radius: 8px; background: #fff; color: #2a2a2a; font: inherit; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; }
    .acao:hover { background: #faf7f2; }
    .acao.apagar { color: #a13337; }
    .acao.so-icone { justify-content: center; width: 36px; padding: 0; font-size: 16px; }
    .bloco { padding: 24px; border-radius: 12px; background: #fff; }
    .titulo-bloco { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; }
    h2 { margin: 0 0 4px; font-family: var(--fonte-titulo); font-size: 22px; font-weight: 400; }
    .titulo-bloco p { margin: 0; color: #6b6b6b; font-size: 14px; }
    .contagem { margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #f3ede4; color: #6b6b6b; font-family: inherit; font-size: 12px; font-weight: 600; vertical-align: middle; }
    .adicionar { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; box-sizing: border-box; border: 1.5px dashed #cfc3b2; border-radius: 10px; background: #faf7f2; color: #7a1b22; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
    .adicionar ng-icon { font-size: 22px; }
    .adicionar:hover { border-color: #7a1b22; background: #f5eee5; }
    .adicionar.carrossel { width: 180px; aspect-ratio: 4 / 3; }
    .adicionar.abertura { width: 112px; aspect-ratio: 9 / 16; }
    .galeria { display: flex; flex-wrap: wrap; gap: 12px; }
    .miniatura { position: relative; margin: 0; overflow: hidden; border-radius: 10px; background: #f3ede4; }
    .miniatura > img:first-child { display: block; width: 100%; height: 100%; object-fit: cover; }
    .miniatura.carrossel { width: 180px; aspect-ratio: 4 / 3; }
    .miniatura.abertura { width: 112px; aspect-ratio: 9 / 16; }
    .tela-miniatura { width: 100%; height: 100%; }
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
    figcaption { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; align-items: center; padding: 6px; background: linear-gradient(transparent, rgba(0, 0, 0, 0.55)); }
    .posicao { min-width: 22px; height: 22px; border-radius: 11px; background: #fff; color: #2a2a2a; font-size: 12px; font-weight: 600; line-height: 22px; text-align: center; }
    .botoes { display: flex; gap: 4px; }
    .botoes button { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border: none; border-radius: 8px; background: rgba(255, 255, 255, 0.92); color: #2a2a2a; font-size: 16px; cursor: pointer; }
    .botoes button.oculto { display: none; }
    .botoes .apagar { color: #a13337; }
    .vazio { margin: 12px 0 0; color: #8a8a8a; font-size: 14px; }
    .acoes-modal { display: flex; gap: 12px; margin-top: 16px; }
    .acoes-modal .botao { flex: 1; height: 48px; border: none; border-radius: 10px; background: #7a1b22; color: #fff; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; }
    .acoes-modal .secundario { border: 1px solid #d9d0c2; background: #fff; color: #2a2a2a; }
    @media (max-width: 767px) {
      .area { flex: none; align-content: flex-start; padding: 0 16px 24px; }
      .bloco { padding: 18px; }
      .bloco-carrossel .galeria { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .abertura-conteudo .miniatura.abertura { flex: none; width: 160px; min-height: 0; }
      .botoes button { width: 34px; height: 34px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FotosDeliveryComponent {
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
