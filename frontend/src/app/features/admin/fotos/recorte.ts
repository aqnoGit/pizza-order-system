/** Posição da foto dentro da moldura: deslocamento do canto da foto e zoom (1 = cobre a moldura). */
export interface Enquadramento {
  x: number;
  y: number;
  zoom: number;
}

export interface Medidas {
  larguraFoto: number;
  alturaFoto: number;
  larguraMoldura: number;
  alturaMoldura: number;
}

/** Escala que faz a foto cobrir a moldura inteira no zoom 1. */
export function escalaBase(m: Medidas): number {
  return Math.max(m.larguraMoldura / m.larguraFoto, m.alturaMoldura / m.alturaFoto);
}

/** Não deixa aparecer espaço vazio na moldura. */
export function limitar(e: Enquadramento, m: Medidas): Enquadramento {
  const escala = escalaBase(m) * e.zoom;
  const largura = m.larguraFoto * escala;
  const altura = m.alturaFoto * escala;
  return {
    zoom: e.zoom,
    x: Math.min(0, Math.max(m.larguraMoldura - largura, e.x)),
    y: Math.min(0, Math.max(m.alturaMoldura - altura, e.y)),
  };
}

export function centralizado(m: Medidas): Enquadramento {
  const escala = escalaBase(m);
  return {
    zoom: 1,
    x: (m.larguraMoldura - m.larguraFoto * escala) / 2,
    y: (m.alturaMoldura - m.alturaFoto * escala) / 2,
  };
}

/** Muda o zoom mantendo o centro da moldura no mesmo ponto da foto. */
export function comZoom(e: Enquadramento, zoom: number, m: Medidas): Enquadramento {
  const antes = escalaBase(m) * e.zoom;
  const depois = escalaBase(m) * zoom;
  const cx = (m.larguraMoldura / 2 - e.x) / antes;
  const cy = (m.alturaMoldura / 2 - e.y) / antes;
  return limitar({ zoom, x: m.larguraMoldura / 2 - cx * depois, y: m.alturaMoldura / 2 - cy * depois }, m);
}

/** Pedaço da foto original que fica visível: [x, y, largura, altura] em pixels da foto. */
export function areaDaFoto(e: Enquadramento, m: Medidas): [number, number, number, number] {
  const escala = escalaBase(m) * e.zoom;
  return [-e.x / escala, -e.y / escala, m.larguraMoldura / escala, m.alturaMoldura / escala];
}
