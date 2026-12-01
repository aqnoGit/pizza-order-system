export const PIX_RECEBEDOR = {
  chave: '36107615000169',
  nome: 'Cristiane S Aquino Rios',
  cidade: 'Varzea do Poco',
};

function campo(id: string, valor: string): string {
  return id + valor.length.toString().padStart(2, '0') + valor;
}

function limpar(texto: string, maximo: number): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .toUpperCase()
    .trim()
    .slice(0, maximo)
    .trim();
}

export function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function pixCopiaECola(valor: number, identificador: string): string {
  const txid = identificador.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', PIX_RECEBEDOR.chave);
  const semCrc =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    campo('54', valor.toFixed(2)) +
    campo('58', 'BR') +
    campo('59', limpar(PIX_RECEBEDOR.nome, 25)) +
    campo('60', limpar(PIX_RECEBEDOR.cidade, 15)) +
    campo('62', campo('05', txid)) +
    '6304';
  return semCrc + crc16(semCrc);
}
