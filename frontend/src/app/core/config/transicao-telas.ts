import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

type Sentido = 'avanca' | 'volta' | 'troca';

/** Quanto mais fundo no pedido, maior o nível; as abas do menu ficam no 0. */
const NIVEIS: Record<string, number> = { finalizar: 1, pizza: 2, calzone: 2, pedido: 2, entrar: 3 };

function nivel(rota: ActivatedRouteSnapshot): number {
  let atual: ActivatedRouteSnapshot | null = rota;
  while (atual) {
    const trecho = atual.url[0]?.path;
    if (trecho) {
      return NIVEIS[trecho] ?? 0;
    }
    atual = atual.firstChild;
  }
  return 0;
}

function menosMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let ultimaTroca = performance.now();

/** Avisado pelo layout a cada passo da navegação. */
export function registrarTrocaDeTela(): void {
  ultimaTroca = performance.now();
}

/** Durante a troca de tela a barra de ação já nasce no lugar; fora dela (item novo na sacola), sobe. */
export function trocandoDeTela(): boolean {
  return performance.now() - ultimaTroca < 600;
}

/** O atributo liga os estilos da transição (styles.scss) só enquanto ela acontece. */
function marcar(transicao: ViewTransition, sentido: Sentido, alcance: 'rota' | 'etapa'): void {
  const raiz = document.documentElement;
  const chave = `${Date.now()}-${Math.random()}`;
  raiz.dataset['transicao'] = sentido;
  raiz.dataset['transicaoAlcance'] = alcance;
  raiz.dataset['transicaoChave'] = chave;
  const limpar = () => {
    // Se outra transição já começou, quem limpa é ela.
    if (raiz.dataset['transicaoChave'] === chave) {
      delete raiz.dataset['transicao'];
      delete raiz.dataset['transicaoAlcance'];
      delete raiz.dataset['transicaoChave'];
    }
  };
  transicao.finished.then(limpar, limpar);
}

/** Troca de rota: só o delivery desliza; gestão, garçom e cozinha continuam sem animação. */
export function animarRota({ transition, from, to }: ViewTransitionInfo): void {
  if (!document.querySelector('app-entrega-layout') || menosMovimento()) {
    transition.skipTransition();
    return;
  }
  const diferenca = nivel(to) - nivel(from);
  marcar(transition, diferenca > 0 ? 'avanca' : diferenca < 0 ? 'volta' : 'troca', 'rota');
}

/** Troca de etapa dentro da mesma rota, com o mesmo movimento. "atualizar" precisa deixar a tela já renderizada. */
export function animarEtapa(sentido: Sentido, atualizar: () => void): void {
  if (!('startViewTransition' in document) || menosMovimento()) {
    atualizar();
    return;
  }
  const transicao = document.startViewTransition(atualizar);
  transicao.ready.catch(() => undefined);
  marcar(transicao, sentido, 'etapa');
}
