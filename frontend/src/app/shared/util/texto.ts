export function iniciais(nome: string): string {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('');
}

export function formatarTelefone(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 2) {
    return digitos;
  }
  if (digitos.length <= 6) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  }
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export function lerValorEmReais(texto: string): number | null {
  const limpo = texto.replace(/[^\d,.]/g, '');
  const pontoDeMilhar = limpo.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(limpo);
  const normalizado = pontoDeMilhar ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  const valor = Number(normalizado);
  return normalizado !== '' && Number.isFinite(valor) ? Math.round(valor * 100) / 100 : null;
}

export function formatarValorDigitado(texto: string): string {
  const centavos = Number(texto.replace(/\D/g, '').slice(0, 9));
  return centavos ? (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '';
}

export function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/**
 * Nome do item como a equipe e o cliente leem: o calzone é cadastrado só com o sabor
 * ("Calpira"), então ganha a palavra "Calzone" na frente, se ainda não tiver.
 */
export function nomeDoItem(nome: string, categoria?: string | null): string {
  const ehCalzone = /calzone/i.test(categoria ?? '');
  return ehCalzone && !/^calzone\b/i.test(nome.trim()) ? `Calzone ${nome}` : nome;
}
