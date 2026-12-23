import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { ContadorQuantidadeComponent } from '../../shared/contador-quantidade/contador-quantidade.component';
import { CampoObservacaoComponent } from '../../shared/campo-observacao/campo-observacao.component';
import { ROTAS } from '../../core/config/caminhos';
import { animarEtapa } from '../../core/config/transicao-telas';
import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ApplicationRef, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBanknote, lucideBike, lucideCreditCard, lucideMapPin, lucidePlus, lucideStar, lucideStore } from '@ng-icons/lucide';
import { iconePix } from '../../shared/icones/icone-pix';
import { SimNaoComponent } from '../../shared/sim-nao/sim-nao.component';
import { BotaoComponent } from '../../shared/botao/botao.component';
import { CartaoOpcaoComponent } from '../../shared/escolha/cartao-opcao.component';
import { descreverDuracao } from '../../shared/util/data';
import { formatarValorDigitado, lerValorEmReais } from '../../shared/util/texto';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';
import { FormaPagamentoEntrega, ROTULO_PAGAMENTO, formatarPontos } from './dados';
import { EntregaService, ItemCarrinho } from './entrega.service';
import { EnderecoPizzariaComponent } from './endereco-pizzaria.component';
import { VoltarEntregaService } from './voltar-entrega.service';

const FECHADA = 'Estamos fechados agora, os pedidos voltam quando abrirmos';
const FORMAS: FormaPagamentoEntrega[] = ['PIX', 'CARTAO', 'DINHEIRO'];

/** Refri em lata ("LT", "lata") ou de 1 litro; sucos e águas ficam de fora. */
function refriLataOuLitro(nome: string): boolean {
  return /\b(lt|lata)\b|\b1\s?l\b/i.test(nome) && !/suco|água|agua/i.test(nome);
}

@Component({
  selector: 'app-finalizar-entrega',
  imports: [BarraAcaoComponent, BotaoComponent, EnderecoPizzariaComponent, CartaoOpcaoComponent, CampoObservacaoComponent, ContadorQuantidadeComponent, MoedaPipe, NgIcon, NgTemplateOutlet, SimNaoComponent],
  viewProviders: [provideIcons({ lucideBanknote, lucideBike, lucideCreditCard, iconePix, lucideMapPin, lucidePlus, lucideStar, lucideStore })],
  template: `
    <!-- A sacola vai em 2 etapas: os itens; depois entrega e pagamento. No fim, a revisão.
         Na 2ª etapa, a seta do cabeçalho volta para os itens. -->
    @if (etapa() === 1) {
      <section class="bloco">
        <div class="cabecalho-sacola">
          <h1>Seu pedido</h1>
        </div>
        <ul class="itens">
          @for (item of servico.itens(); track item.chave) {
            <li class="item">
              <!-- Texto todo numa coluna só (nome, detalhes, preço e ações); o contador no topo, à direita. -->
              <div class="texto-item">
                <span class="titulo-item">{{ tituloItem(item) }}</span>
                @for (detalhe of detalhesItem(item); track $index) {
                  <span class="descricao-item">{{ detalhe }}</span>
                }
                <strong class="preco-item">
                  @if (item.porPontos) {
                    {{ pontosTexto((item.pontos ?? 0) * item.quantidade) }} <small>pts</small>
                    @if (item.dinheiro) {
                      + {{ item.dinheiro * item.quantidade | moeda }}
                    }
                  } @else {
                    {{ item.preco * item.quantidade | moeda }}
                  }
                </strong>
                @if (item.pontosBorda !== null) {
                  <button type="button" class="pilula-pontos ativa" (click)="servico.tirarBordaPorPontos(item.chave)">
                    ✓ Borda com pontos (-{{ pontosTexto(item.pontosBorda) }} pts) · Remover
                  </button>
                }
                @if (servico.rotaDeEdicao(item.chave); as rota) {
                  <button type="button" class="alterar-item" (click)="editar($event, rota)">Alterar</button>
                }
              </div>
              <!-- Item de pontos (ou pizza com borda de pontos) vale uma unidade: só a lixeira funciona. -->
              @let unidadeUnica = item.porPontos || item.pontosBorda !== null;
              <app-contador-quantidade
                class="contador-item"
                [capsula]="true"
                [quantidade]="item.quantidade"
                [minimo]="unidadeUnica ? item.quantidade : 1"
                [maximo]="unidadeUnica ? item.quantidade : semLimite"
                [lixeiraNoMinimo]="true"
                (quantidadeChange)="servico.alterarQuantidadeItem(item.chave, $event - item.quantidade)"
                (remover)="servico.removerItem(item.chave)"
              />
            </li>
          } @empty {
            <li class="vazio">Seu carrinho está vazio.</li>
          }
        </ul>
        <app-botao [larga]="true" (acionar)="adicionarMais()">Adicionar mais itens</app-botao>
      </section>

      @if (sugestoes().length > 0) {
        <section class="bloco">
          <h2>Peça também</h2>
          <ul class="sugestoes">
            @for (linha of sugestoes(); track linha.chave) {
              <li>
                <span class="sugestao-nome">{{ linha.nome }}</span>
                <span class="sugestao-rodape">
                  <span class="sugestao-preco">{{ linha.preco | moeda }}</span>
                  <button type="button" class="sugestao-mais" [attr.aria-label]="'Adicionar ' + linha.nome" (click)="servico.adicionar(linha.chave)">
                    <ng-icon name="lucidePlus" />
                  </button>
                </span>
              </li>
            }
          </ul>
        </section>
      }

      <section class="bloco">
        <app-campo-observacao [(valor)]="observacao" [linhas]="2" />
      </section>

      <section class="bloco">
        <h2>Resumo de valores</h2>
        <ng-container [ngTemplateOutlet]="resumo" />
      </section>
    }

    @if (etapa() === 2) {
      <section class="bloco">
        <h2>Como você quer receber?</h2>
        <div class="opcoes-receber" role="radiogroup" aria-label="Entrega ou retirada">
          <app-cartao-opcao
            titulo="Entrega"
            icone="lucideBike"
            [detalhe]="servico.tempos() ? duracao(servico.tempos()!.entregaMin) : null"
            [valor]="servico.taxa() | moeda"
            [ativa]="!servico.retirada()"
            (escolher)="mudarRecebimento(false)"
          />
          <app-cartao-opcao
            titulo="Retirada na pizzaria"
            icone="lucideStore"
            [detalhe]="servico.tempos() ? duracao(servico.tempos()!.retiradaMin) : null"
            valor="Grátis"
            [ativa]="servico.retirada()"
            (escolher)="mudarRecebimento(true)"
          />
        </div>
        @if (servico.retirada()) {
          <div class="endereco-retirada">
            <ng-icon name="lucideMapPin" aria-hidden="true" />
            <strong>Onde retirar</strong>
            <app-endereco-pizzaria [duasLinhas]="true" />
          </div>
        }
        <p class="somente-delivery">
          Pedidos aqui são só para entrega ou retirada. Para comer no salão, o pedido deve ser feito direto ao atendente.
        </p>
      </section>

      @if (!servico.retirada()) {
        <section class="bloco">
          <h2>Endereço de entrega</h2>
          <div class="grade">
            <label class="larga">
              <span>Rua *</span>
              <input type="text" class="campo-rua" autocomplete="address-line1" [class.falta]="faltaEndereco() && !ruaOk()" [attr.aria-invalid]="faltaEndereco() && !ruaOk()" [value]="rua()" (input)="rua.set(valor($event)); snackbar.fechar()" />
            </label>
            <label>
              <span>Número</span>
              <input type="text" inputmode="numeric" autocomplete="address-line2" [value]="numero()" (input)="numero.set(valor($event))" />
            </label>
            <label>
              <span>Bairro *</span>
              <input type="text" class="campo-bairro" [class.falta]="faltaEndereco() && !bairroOk()" [attr.aria-invalid]="faltaEndereco() && !bairroOk()" [value]="bairro()" (input)="bairro.set(valor($event)); snackbar.fechar()" />
            </label>
            <label class="larga">
              <span>Ponto de referência</span>
              <input type="text" [value]="complemento()" (input)="complemento.set(valor($event))" />
            </label>
          </div>
        </section>
      }

      <!-- Tudo pago com pontos e sem taxa: não há o que pagar. -->
      @if (!semPagamento()) {
      <section class="bloco">
        <h2>Pagamento</h2>
        <div class="formas" role="radiogroup" aria-label="Forma de pagamento">
          @for (forma of formas; track forma) {
            <app-cartao-opcao
              [titulo]="rotulo(forma)"
              [icone]="iconeDaForma[forma]"
              [ativa]="pagamento() === forma"
              (escolher)="pagamento.set(forma); snackbar.fechar()"
            />
          }
        </div>
        @if (pagamento() === 'DINHEIRO') {
          <div class="sub-pergunta">
            <p class="pergunta">Precisa de troco?</p>
            <app-sim-nao rotulo="Precisa de troco?" [(resposta)]="querTroco" (respostaChange)="snackbar.fechar()" />
            @if (querTroco()) {
              <label class="larga">
                <span>Troco para quanto? (R$) *</span>
                <input type="text" inputmode="numeric" placeholder="0,00" [value]="trocoTexto()" (input)="digitarTroco($event)" />
              </label>
              @if (troco(); as valorTroco) {
                <p class="aviso-retirada">Levaremos {{ valorTroco | moeda }} de troco.</p>
              }
            }
          </div>
        }
      </section>
      }

      <section class="bloco">
        <h2>Resumo de valores</h2>
        <ng-container [ngTemplateOutlet]="resumo" />
      </section>
    }

    <ng-template #resumo>
      <div class="totais">
        <!-- Com pontos: os itens a preço cheio e, abaixo, quanto os pontos descontaram. -->
        <span>Total dos itens</span><span>{{ itensSemPontos() | moeda }}</span>
        @if (servico.pontosUsados() > 0) {
          <span>Pontos usados</span>
          <span class="desconto-pontos">-{{ descontoDosPontos() | moeda }}</span>
        }
        @if (!servico.retirada()) {
          <span>Taxa de entrega</span><span>{{ servico.taxaAtual() | moeda }}</span>
        }
        <strong class="total">Total</strong><strong class="total">{{ servico.total() | moeda }}</strong>
      </div>
    </ng-template>

    <!-- A mesma barra nas duas etapas: o total à esquerda e o próximo passo à direita. -->
    <app-barra-acao
      [detalhe]="servico.retirada() ? 'Total' : 'Total com entrega'"
      [valor]="servico.total() | moeda"
      [desabilitado]="enviando()"
      (acionar)="etapa() === 1 ? continuar() : confirmar()"
    >
      {{ etapa() === 1 ? 'Continuar' : 'Revisar pedido' }}
    </app-barra-acao>

    <!-- Revisão antes de enviar: sobe de baixo, com o resumo da entrega e do pagamento. -->
    @if (revisando()) {
      <div class="revisao-fundo" animate.leave="saindo" (click)="revisando.set(false)"></div>
      <section class="revisao" animate.leave="saindo" role="dialog" aria-modal="true" aria-labelledby="titulo-revisao" (keydown.escape)="revisando.set(false)">
        <span class="revisao-alca" aria-hidden="true"></span>
        <h2 id="titulo-revisao">Revise o seu pedido</h2>
        <div class="revisao-corpo">
        <ul class="revisao-itens" aria-label="Itens do pedido">
          @for (item of servico.itens(); track item.chave) {
            <li>
              <span class="revisao-quantidade">{{ item.quantidade }}x</span>
              <span class="revisao-item">
                <strong>{{ tituloItem(item) }}</strong>
                @if (descricaoItem(item); as descricao) {
                  <small>{{ descricao }}</small>
                }
                @if (item.pontosBorda !== null) {
                  <small>Borda com pontos (-{{ pontosTexto(item.pontosBorda) }} pts)</small>
                }
              </span>
              <span class="revisao-preco">
                @if (item.porPontos) {
                  {{ pontosTexto((item.pontos ?? 0) * item.quantidade) }} <small>pts</small>
                  @if (item.dinheiro) {
                    + {{ item.dinheiro * item.quantidade | moeda }}
                  }
                } @else {
                  {{ item.preco * item.quantidade | moeda }}
                }
              </span>
            </li>
          }
        </ul>
        <ul class="revisao-linhas">
          <li>
            <ng-icon [name]="servico.retirada() ? 'lucideStore' : 'lucideBike'" aria-hidden="true" />
            <span>
              <strong>{{ servico.retirada() ? 'Retirada na pizzaria' : 'Entrega' }}</strong>
              @if (servico.tempos(); as tempos) {
                <small>{{ duracao(servico.retirada() ? tempos.retiradaMin : tempos.entregaMin) }}</small>
              }
            </span>
          </li>
          @if (!servico.retirada()) {
            <li>
              <ng-icon name="lucideMapPin" aria-hidden="true" />
              <span>
                <strong>{{ rua().trim() }}{{ numero().trim() ? ', ' + numero().trim() : '' }}</strong>
                <small>{{ bairro().trim() }}{{ complemento().trim() ? ' · ' + complemento().trim() : '' }}</small>
              </span>
            </li>
          } @else {
            <li>
              <ng-icon name="lucideMapPin" aria-hidden="true" />
              <span class="revisao-endereco">
                <strong>Onde retirar</strong>
                <app-endereco-pizzaria [duasLinhas]="true" />
              </span>
            </li>
          }
          @if (servico.pontosUsados() > 0) {
            <li>
              <ng-icon name="lucideStar" aria-hidden="true" />
              <span>
                <strong>Pontos usados</strong>
                <small>{{ pontosTexto(servico.pontosUsados()) }} pts</small>
              </span>
            </li>
          }
          <li>
            <ng-icon [name]="semPagamento() ? 'lucideStar' : iconeDaForma[pagamento()]" aria-hidden="true" />
            <span>
              <strong>Pagamento</strong>
              <small>
                @if (semPagamento()) {
                  Nada a pagar
                } @else {
                  {{ rotulo(pagamento()) }}
                  @if (pagamento() === 'DINHEIRO' && querTroco() && troco() > 0) {
                    · troco de {{ troco() | moeda }}
                  }
                }
              </small>
            </span>
          </li>
        </ul>
        </div>
        <ng-container [ngTemplateOutlet]="resumo" />
        <app-botao [larga]="true" [carregando]="enviando()" (acionar)="enviar()">
          Fazer pedido
        </app-botao>
        <app-botao class="revisao-alterar" variante="texto" [larga]="true" (acionar)="revisando.set(false)">Alterar pedido</app-botao>
      </section>
    }
  `,
  styles: `
    /* Sugestões em faixa que rola para o lado: nome em cima, preço e + embaixo, sem se sobrepor. */
    .sugestoes {
      display: flex;
      gap: 10px;
      margin: 0 -16px;
      padding: 2px 16px 4px;
      list-style: none;
      overflow-x: auto;
      scroll-snap-type: x proximity;
      scroll-padding: 0 16px;
      scrollbar-width: none;
    }
    .sugestoes::-webkit-scrollbar {
      display: none;
    }
    .sugestoes li {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      /* Poucos cartões dividem a largura toda; muitos ficam com 140px e rolam. */
      flex: 1 0 140px;
      box-sizing: border-box;
      padding: 12px;
      border: 1px solid #ececec;
      border-radius: 12px;
      background: #fff;
      scroll-snap-align: start;
    }
    .sugestao-nome {
      display: -webkit-box;
      min-height: calc(2 * 1.35em);
      overflow: hidden;
      font-size: 14px;
      line-height: 1.35;
      color: #2a2a2a;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
    .sugestao-rodape {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .sugestao-preco {
      font-size: 14px;
      font-weight: 600;
      color: #1f1f1f;
      white-space: nowrap;
    }
    .sugestao-mais {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      padding: 0;
      border: 1px solid #e2e2e2;
      border-radius: 50%;
      background: #fff;
      color: var(--cor-marca, #5c1616);
      cursor: pointer;
    }
    .sugestao-mais:hover {
      border-color: var(--cor-marca, #5c1616);
    }
    .sugestao-mais ng-icon {
      font-size: 16px;
    }
    .totais .desconto-pontos {
      color: #2e7d32;
    }
    .opcoes-receber {
      display: grid;
      gap: 10px;
    }
    .revisao-fundo {
      position: fixed;
      inset: 0;
      z-index: 30;
      background: rgba(0, 0, 0, 0.45);
      -webkit-backdrop-filter: blur(6px);
      backdrop-filter: blur(6px);
      animation: aparecer 0.28s ease-out;
    }
    .revisao-fundo.saindo {
      animation: sumir 0.24s ease-in forwards;
    }
    @keyframes sumir {
      to {
        opacity: 0;
      }
    }
    @keyframes aparecer {
      from {
        opacity: 0;
      }
    }
    .revisao {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 31;
      box-sizing: border-box;
      width: 100%;
      max-width: 560px;
      margin: 0 auto;
      padding: 10px 20px calc(8px + max(20px, env(safe-area-inset-bottom)));
      border-radius: 20px 20px 0 0;
      background: #fff;
      display: flex;
      flex-direction: column;
      max-height: 88vh;
      max-height: 88dvh;
      animation: subir 0.36s cubic-bezier(0.22, 0.8, 0.26, 1);
    }
    .revisao.saindo {
      animation: descer 0.24s ease-in forwards;
    }
    @keyframes descer {
      to {
        transform: translateY(100%);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .revisao-fundo,
      .revisao {
        animation-duration: 0.01ms !important;
      }
    }
    @keyframes subir {
      from {
        transform: translateY(100%);
      }
    }
    .revisao-alca {
      display: block;
      flex: none;
      width: 40px;
      height: 4px;
      margin: 0 auto 16px;
      border-radius: 2px;
      background: #dcdcdc;
    }
    .revisao h2 {
      margin: 0 0 8px;
      text-align: center;
      font-size: 20px;
      font-weight: 600;
      color: #1f1f1f;
    }
    /* Pedido grande: só o miolo rola; o título, o total e os botões ficam sempre à vista. */
    .revisao-corpo {
      flex: 0 1 auto;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .revisao .totais {
      flex: none;
      margin-bottom: 16px;
    }
    .revisao-itens {
      display: grid;
      gap: 12px;
      margin: 0;
      padding: 10px 0 14px;
      border-bottom: 1px solid #ece6da;
      list-style: none;
    }
    .revisao-itens li {
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 10px;
      font-size: 15px;
      color: #1f1f1f;
    }
    .revisao-quantidade {
      min-width: 22px;
      color: #6e6862;
    }
    .revisao-item {
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    .revisao-item strong {
      font-weight: 600;
    }
    .revisao-item small {
      font-size: 14px;
      color: #6e6862;
    }
    .revisao-preco {
      white-space: nowrap;
    }
    .revisao-linhas {
      margin: 0 0 10px;
      padding: 0;
      list-style: none;
    }
    .revisao-linhas li {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 14px 0;
    }
    .revisao-endereco {
      flex: 1;
      color: #7a7a7a;
    }
    .revisao-linhas ng-icon {
      flex: none;
      font-size: 22px;
      color: #2a2a2a;
    }
    .revisao-linhas li > span {
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    .revisao-linhas strong {
      font-size: 15px;
      font-weight: 600;
      color: #1f1f1f;
    }
    .revisao-linhas small {
      font-size: 14px;
      color: #7a7a7a;
    }
    .revisao-alterar {
      margin-top: 4px;
    }
    .pergunta {
      margin: 4px 0 0;
      font-size: 15px;
      font-weight: 600;
      color: #2a2a2a;
    }
    /* Texto sempre no centro, como em "Ver sacola". */
    .acao {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      white-space: nowrap;
      align-items: center;
      width: 100%;
    }
    /* Mesmas medidas dos cartões acima (margem, ícone e distância), para os textos ficarem na mesma linha. */
    .endereco-retirada {
      display: grid;
      grid-template-columns: 20px 1fr;
      align-items: center;
      gap: 2px 12px;
      padding: 14px 17px;
      border-radius: 10px;
      background: var(--creme, #f6f1ea);
      color: #2a2a2a;
    }
    .endereco-retirada ng-icon {
      grid-row: 1 / span 2;
      font-size: 20px;
      color: var(--cor-marca, #5c1616);
    }
    .endereco-retirada strong {
      font-size: 15px;
      font-weight: 600;
    }
    .somente-delivery {
      margin: 0;
      font-size: 13px;
      line-height: 1.5;
      color: #8a8a8a;
    }
    .aviso-retirada {
      margin: 0;
      font-size: 14px;
      color: #2a2a2a;
    }
    .item {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: start;
      gap: 16px;
      padding: 16px 0;
    }
    .texto-item {
      display: grid;
      justify-items: start;
      gap: 4px;
      min-width: 0;
    }
    .titulo-item {
      font-size: 15px;
      line-height: 22px;
      font-weight: 600;
      color: #2a2a2a;
    }
    .preco-item {
      margin-top: 4px;
      font-size: 15px;
      white-space: nowrap;
    }
    .texto-item .alterar-item {
      margin-top: 4px;
    }
    .alterar-item {
      padding: 0;
      border: none;
      background: none;
      font: inherit;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--cor-marca, #5c1616);
      cursor: pointer;
    }
    .alterar-item:hover {
      text-decoration: underline;
    }
    /* Cápsula de 32px centralizada na linha do nome, de 22px. */
    .contador-item {
      margin-top: -5px;
    }
    .pilula-pontos {
      padding: 6px 12px;
      border: 1px solid #e2dcd5;
      border-radius: 999px;
      background: #f7f5f2;
      color: #6b1d1d;
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    /* Pontos já aplicados: a pílula ganha a borda vinho e tocar nela remove a troca. */
    .pilula-pontos.ativa {
      border-color: var(--cor-marca, #5c1616);
      background: #fff;
      color: var(--cor-marca, #5c1616);
    }
    .preco-item small {
      font-size: 12px;
      font-weight: 500;
      color: #9a948d;
    }
    .cabecalho-sacola {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .descricao-item {
      min-width: 0;
      font-size: 13px;
      color: #8a8a8a;
      overflow-wrap: anywhere;
    }
    .vazio {
      color: #6b6b6b;
    }
    .bloco {
      display: grid;
      gap: 12px;
      padding: 16px 0;
      background: #fff;
    }
    .bloco + .bloco {
      border-top: 1px solid #ece6da;
    }
    h1,
    h2 {
      margin: 0;
      font-family: var(--fonte-titulo, serif);
      font-weight: 400;
    }
    h1 {
      font-size: 26px;
    }
    h2 {
      font-size: 20px;
    }
    .itens {
      display: grid;
      gap: 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .itens li + li {
      border-top: 1px solid #ece6da;
    }
    .totais {
      font-variant-numeric: tabular-nums;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 6px 12px;
      padding-top: 12px;
      border-top: 1px solid #ece6da;
      font-size: 14px;
      color: #8a8a8a;
    }
    .totais span:nth-child(even),
    .totais strong:last-child {
      text-align: right;
    }
    .totais .total {
      margin-top: 4px;
      font-size: 17px;
      color: #2a2a2a;
    }
    .totais .total:last-child {
      color: var(--cor-marca, #5c1616);
      font-weight: 700;
    }
    /* Tempo médio + aviso do salão num box informativo sutil. */
    .box-info .somente-delivery {
      margin: 0;
      font-size: 12.5px;
      line-height: 1.45;
    }
    .grade {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .larga {
      grid-column: 1 / -1;
    }
    label {
      display: grid;
      gap: 6px;
    }
    label span {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    input {
      height: 44px;
      padding: 0 12px;
      box-sizing: border-box;
      width: 100%;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      font: inherit;
      font-size: 15px;
    }
    input.falta {
      border-color: #b3261e;
      background: #fdf6f5;
    }
    input:focus {
      outline: none;
      border-color: var(--cor-marca, #5c1616);
    }
    .formas {
      display: grid;
      gap: 10px;
    }
    /* Pergunta complementar (cartão / troco) agrupada num card suave. */
    .sub-pergunta {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 16px;
    }
    .sub-pergunta .pergunta {
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinalizarEntregaComponent {
  protected readonly servico = inject(EntregaService);
  protected readonly funcionamento = inject(FuncionamentoService);
  private readonly router = inject(Router);
  protected readonly snackbar = inject(SnackbarService);
  private readonly elemento: ElementRef<HTMLElement> = inject(ElementRef);

  protected readonly formas = FORMAS;
  protected readonly semLimite = Number.POSITIVE_INFINITY;
  protected readonly iconeDaForma: Record<FormaPagamentoEntrega, string> = {
    PIX: 'iconePix',
    CARTAO: 'lucideCreditCard',
    DINHEIRO: 'lucideBanknote',
    EM_ABERTO: 'lucideCreditCard',
  };
  protected readonly rua = signal('');
  protected readonly numero = signal('');
  protected readonly bairro = signal('');
  protected readonly complemento = signal('');
  protected readonly ruaOk = computed(() => this.rua().trim().length >= 3);
  protected readonly bairroOk = computed(() => this.bairro().trim().length >= 2);
  protected readonly pagamento = signal<FormaPagamentoEntrega>('PIX');
  protected readonly semPagamento = computed(() => this.servico.itens().length > 0 && this.servico.total() === 0);
  protected readonly observacao = signal('');
  protected readonly querTroco = signal<boolean | null>(true);
  protected readonly trocoTexto = signal('');
  private readonly trocoPara = computed(() =>
    this.pagamento() === 'DINHEIRO' && this.querTroco() ? lerValorEmReais(this.trocoTexto()) : null,
  );
  protected readonly duracao = descreverDuracao;

  protected digitarTroco(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    campo.value = formatarValorDigitado(campo.value);
    this.trocoTexto.set(campo.value);
    this.snackbar.fechar();
  }

  protected readonly troco = computed(() => Math.max((this.trocoPara() ?? 0) - this.servico.total(), 0));
  /** Tentou revisar sem rua ou bairro: marca os campos que faltam. */
  protected readonly faltaEndereco = signal(false);
  protected readonly enviando = signal(false);
  protected readonly revisando = signal(false);
  protected readonly etapa = signal<1 | 2>(1);
  private readonly app = inject(ApplicationRef);
  private readonly voltar = inject(VoltarEntregaService);
  /**
   * Dá para seguir só com comida na sacola, a pizzaria aberta e algo de valor: um pedido de R$ 0,00 só vale
   * quando foi todo pago com pontos.
   */
  protected readonly podeSeguir = computed(
    () =>
      this.servico.temComida() &&
      this.funcionamento.aberta() !== false &&
      (this.servico.total() > 0 || this.servico.pontosUsados() > 0),
  );
  /** O que falta para seguir, dito no toque do botão. */
  private motivoParaNaoSeguir(): string {
    if (this.funcionamento.aberta() === false) {
      return FECHADA;
    }
    return this.servico.temComida()
      ? 'Este pedido está sem valor, confira os itens da sacola'
      : 'Não aceitamos pedidos apenas de bebidas';
  }

  /** Quanto os itens custariam sem os pontos: os trocados a preço cheio, com a borda. */
  protected readonly itensSemPontos = computed(() =>
    this.servico.itens().reduce((soma, item) => soma + (item.precoCheio ?? item.preco) * item.quantidade, 0),
  );
  protected readonly descontoDosPontos = computed(() => Math.max(this.itensSemPontos() - this.servico.subtotal(), 0));
  /** Refrigerantes em lata e de 1L que ainda não estão na sacola, dos mais baratos para os mais caros. */
  protected readonly sugestoes = computed(() => {
    const naSacola = new Set(this.servico.itens().map((item) => item.produtoId));
    return this.servico
      .linhas()
      .filter((linha) => linha.grupo === 'Bebidas' && refriLataOuLitro(linha.nome) && !naSacola.has(linha.produtoId))
      .sort((a, b) => a.preco - b.preco || a.nome.localeCompare(b.nome))
      .slice(0, 8);
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.voltar.acao.set(null));
    if (!this.servico.cliente()) {
      this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.finalizar } });
      return;
    }
    this.servico.carregarTempos();
    this.servico.carregarPontos();
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
  }

  protected readonly pontosTexto = formatarPontos;

  protected tituloItem(item: ItemCarrinho): string {
    if (item.tamanho) {
      return item.tamanho === 'GRANDE' ? 'Pizza G' : 'Pizza M';
    }
    return item.chave.startsWith('calzone:') ? 'Calzone' : item.nome;
  }

  /** Sabores, borda e observação, um por linha na sacola. */
  protected detalhesItem(item: ItemCarrinho): string[] {
    return [...this.composicaoItem(item), ...(item.observacao ? [`Obs: ${item.observacao}`] : [])];
  }

  /** Na revisão vão só os sabores e a borda; a observação já aparece na sacola. */
  protected descricaoItem(item: ItemCarrinho): string {
    return this.composicaoItem(item).join(' · ');
  }

  private composicaoItem(item: ItemCarrinho): string[] {
    const ehMontado = !!item.tamanho || item.chave.startsWith('calzone:');
    return [ehMontado ? item.nome : '', item.rotulo].filter((parte) => !!parte);
  }

  protected editar(evento: Event, rota: string): void {
    evento.preventDefault();
    this.router.navigateByUrl(rota);
  }

  protected rotulo(forma: FormaPagamentoEntrega): string {
    return ROTULO_PAGAMENTO[forma];
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  /** Trocar entrega/retirada apaga o aviso da escolha anterior (ex.: endereço que faltava). */
  protected mudarRecebimento(retirada: boolean): void {
    this.servico.retirada.set(retirada);
    this.snackbar.fechar();
  }

  protected adicionarMais(): void {
    this.router.navigateByUrl(ROTAS.entrega.inicio);
  }

  private voltarEtapa(): void {
    this.snackbar.fechar();
    this.irPara(1);
  }

  /** "Continuar" dos itens para a entrega e o pagamento. */
  protected continuar(): void {
    if (this.servico.itens().length === 0) {
      this.router.navigateByUrl(ROTAS.entrega.inicio);
      return;
    }
    if (!this.podeSeguir()) {
      this.snackbar.mostrar(this.motivoParaNaoSeguir());
      return;
    }
    this.snackbar.fechar();
    this.irPara(2);
  }

  private irPara(etapa: 1 | 2): void {
    this.voltar.acao.set(etapa === 2 ? () => this.voltarEtapa() : null);
    animarEtapa(etapa === 2 ? 'avanca' : 'volta', () => {
      this.etapa.set(etapa);
      this.app.tick();
      document.querySelector('.conteudo')?.scrollTo({ top: 0 });
    });
    window.scrollTo({ top: 0 });
  }

  /** "Revisar pedido": confere endereço e troco e abre a revisão. */
  protected confirmar(): void {
    if (!this.podeSeguir()) {
      this.snackbar.mostrar(this.motivoParaNaoSeguir());
      return;
    }
    if (!this.servico.retirada() && (!this.ruaOk() || !this.bairroOk())) {
      this.faltaEndereco.set(true);
      this.snackbar.mostrar('Preencha rua e bairro para a entrega');
      this.elemento.nativeElement
        .querySelector(this.ruaOk() ? '.campo-bairro' : '.campo-rua')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!this.semPagamento() && this.pagamento() === 'DINHEIRO' && this.querTroco() && this.troco() === 0) {
      this.snackbar.mostrar(
        this.trocoPara() ? 'O valor para troco precisa ser maior que o total do pedido' : 'Informe para quanto você precisa de troco',
      );
      return;
    }
    this.snackbar.fechar();
    this.revisando.set(true);
    // Já baixa a próxima tela, para a confirmação aparecer na hora ao enviar.
    void import('./acompanhar-pedido.component').catch(() => undefined);
  }

  /** "Fazer pedido" na revisão: envia de fato. */
  protected enviar(): void {
    if (this.enviando()) {
      return;
    }
    const retirada = this.servico.retirada();
    this.enviando.set(true);
    this.servico
      .criarPedido(
        retirada ? null : { rua: this.rua(), numero: this.numero(), bairro: this.bairro(), complemento: this.complemento() },
        // Sem nada a pagar, vai como Pix (o servidor manda direto para a cozinha, sem esperar pagamento).
        this.semPagamento() ? 'PIX' : this.pagamento(),
        this.observacao(),
        this.semPagamento() ? null : this.trocoPara(),
        // Cartão agora é sempre na maquininha, na entrega ou retirada.
        !this.semPagamento() && this.pagamento() === 'CARTAO',
      )
      .subscribe({
        next: (pedido) => this.router.navigateByUrl(ROTAS.entrega.pedido(pedido.id), { replaceUrl: true }),
        error: (erro: HttpErrorResponse) => {
          this.enviando.set(false);
          this.revisando.set(false);
          if (erro.status === 401) {
            this.router.navigate([ROTAS.entrega.entrar], { queryParams: { retorno: ROTAS.entrega.finalizar } });
            return;
          }
          if (erro.status === 409) {
            // A pizzaria fechou enquanto o cliente montava o pedido.
            this.funcionamento.carregar();
            this.snackbar.mostrar(FECHADA);
            return;
          }
          this.snackbar.mostrar('Não foi possível enviar o pedido, tente de novo');
        },
      });
  }
}
