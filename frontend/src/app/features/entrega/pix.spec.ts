import { crc16, pixCopiaECola } from './pix';

describe('pixCopiaECola', () => {
  const codigo = pixCopiaECola(58, 'cee27a1b-0000-4000-8000-000000000001');

  it('leva a chave, o valor, o nome e a cidade no padrão do Pix', () => {
    expect(codigo.startsWith('000201')).toBe(true);
    expect(codigo).toContain('26360014br.gov.bcb.pix011436107615000169');
    expect(codigo).toContain('540558.00');
    expect(codigo).toContain('5923CRISTIANE S AQUINO RIOS');
    expect(codigo).toContain('6014VARZEA DO POCO');
    expect(codigo).toContain('62290525cee27a1b000040008000000');
  });

  it('termina com o CRC16 do restante do código', () => {
    const semCrc = codigo.slice(0, -4);
    expect(semCrc.endsWith('6304')).toBe(true);
    expect(codigo.slice(-4)).toBe(crc16(semCrc));
  });

  it('calcula o CRC16-CCITT padrão (valor de referência de "123456789" é 29B1)', () => {
    expect(crc16('123456789')).toBe('29B1');
  });
});
