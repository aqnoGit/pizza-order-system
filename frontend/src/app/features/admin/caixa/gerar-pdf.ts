/**
 * Gera um PDF simples de uma página, com linhas de texto em Helvetica.
 * Sem biblioteca externa: o arquivo é montado direto no formato PDF 1.4.
 */
export function gerarPdf(linhas: string[]): Uint8Array {
  const sanitizar = (texto: string): string =>
    texto.replace(/−/g, '-').replace(/[^\x00-\xFF]/g, '?');
  const escapar = (texto: string): string =>
    sanitizar(texto).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  // Texto da página: cada linha é ligada à anterior com T* (avança TL pontos).
  const corpo = linhas.map((linha) => `(${escapar(linha)}) Tj T*`).join('\n');
  const fluxo = `BT\n/F1 10 Tf\n16 TL\n50 790 Td\n${corpo}\nET`;

  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${fluxo.length} >>\nstream\n${fluxo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ];

  let pdf = '%PDF-1.4\n';
  const posicoes: number[] = [];
  objetos.forEach((objeto, indice) => {
    posicoes.push(pdf.length);
    pdf += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
  });

  const posicaoXref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  posicoes.forEach((posicao) => {
    pdf += `${String(posicao).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${posicaoXref}\n%%EOF\n`;

  return Uint8Array.from(pdf, (caractere) => caractere.charCodeAt(0));
}
