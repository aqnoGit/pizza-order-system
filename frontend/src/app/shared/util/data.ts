export function dataDoServidor(texto: string): Date {
  const temFuso = /[zZ]$|[+-]\d{2}:\d{2}$/.test(texto);
  return new Date(temFuso ? texto : texto.replace(/(\.\d{3})\d+/, '$1') + 'Z');
}

export function tempoDecorrido(desde: string, agora: number): { minutos: number; texto: string } | null {
  const inicio = dataDoServidor(desde).getTime();
  if (Number.isNaN(inicio)) {
    return null;
  }
  const minutos = Math.max(Math.floor((agora - inicio) / 60000), 0);
  if (minutos < 1) {
    return { minutos, texto: 'agora' };
  }
  if (minutos < 60) {
    return { minutos, texto: `há ${minutos} min` };
  }
  const horas = Math.floor(minutos / 60);
  if (horas < 24) {
    return { minutos, texto: `há ${horas} h` };
  }
  const dias = Math.floor(horas / 24);
  return { minutos, texto: `há ${dias} ${dias === 1 ? 'dia' : 'dias'}` };
}

export function formatarHoraMinuto(minutos: number): string {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
}

export function formatarHoraDigitada(texto: string): string {
  const numero = Number(texto.replace(/\D/g, '').slice(-4));
  const digitos = String(numero).padStart(4, '0');
  return numero ? `${digitos.slice(0, 2)}:${digitos.slice(2)}` : '';
}

export function lerHoraMinuto(texto: string): number {
  const [horas, minutos] = texto.split(':').map(Number);
  return horas * 60 + minutos || 0;
}

export function descreverDuracao(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return [horas ? `${horas} h` : '', resto ? `${resto} min` : ''].filter((parte) => parte !== '').join(' ');
}
