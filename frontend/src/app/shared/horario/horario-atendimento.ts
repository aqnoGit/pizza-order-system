/** Dias da semana ISO: 1 = segunda ... 7 = domingo. */
export const DIAS_DA_SEMANA: { dia: number; curto: string; nome: string }[] = [
  { dia: 1, curto: 'Seg', nome: 'Segunda' },
  { dia: 2, curto: 'Ter', nome: 'Terça' },
  { dia: 3, curto: 'Qua', nome: 'Quarta' },
  { dia: 4, curto: 'Qui', nome: 'Quinta' },
  { dia: 5, curto: 'Sex', nome: 'Sexta' },
  { dia: 6, curto: 'Sáb', nome: 'Sábado' },
  { dia: 7, curto: 'Dom', nome: 'Domingo' },
];

/** Um dia em que a pizzaria abre; horas em "HH:mm". Dia ausente = fechado. */
export interface HorarioDia {
  dia: number;
  abreAs: string;
  fechaAs: string;
}

const curto = (dia: number) => DIAS_DA_SEMANA[dia - 1]?.curto ?? '';

/** "18:00" → "18h", "23:30" → "23h30". */
export function horaCurta(hora: string): string {
  const [h, m] = hora.split(':');
  return `${Number(h)}h${m && m !== '00' ? m : ''}`;
}

/** "Ter a Qui, das 18h às 23h · Sex e Sáb, das 18h às 0h30". Vazio se nada configurado. */
export function descreverHorarios(horarios: HorarioDia[]): string {
  return gruposDeHorario(horarios).join(' · ');
}

/**
 * Junta todos os dias com o mesmo horário: ["Seg, Qui e Dom, das 18h às 23h", "Sáb, das 18h30 às 23h"].
 * Três ou mais dias seguidos viram faixa ("Ter a Qui").
 */
export function gruposDeHorario(horarios: HorarioDia[]): string[] {
  const ordenados = [...horarios].sort((a, b) => a.dia - b.dia);
  const grupos: { dias: number[]; abreAs: string; fechaAs: string }[] = [];
  for (const horario of ordenados) {
    const mesmo = grupos.find((grupo) => grupo.abreAs === horario.abreAs && grupo.fechaAs === horario.fechaAs);
    if (mesmo) {
      mesmo.dias.push(horario.dia);
    } else {
      grupos.push({ dias: [horario.dia], abreAs: horario.abreAs, fechaAs: horario.fechaAs });
    }
  }
  return grupos.map(
    (grupo) => `${descreverDias(grupo.dias)}, das ${horaCurta(grupo.abreAs)} às ${horaCurta(grupo.fechaAs)}`,
  );
}

/** [1, 4, 7] → "Seg, Qui e Dom"; [2, 3, 4, 6] → "Ter a Qui e Sáb"; os 7 → "Todos os dias". */
function descreverDias(dias: number[]): string {
  if (dias.length === 7) {
    return 'Todos os dias';
  }
  const trechos: number[][] = [];
  for (const dia of dias) {
    const ultimo = trechos[trechos.length - 1];
    if (ultimo && ultimo[ultimo.length - 1] === dia - 1) {
      ultimo.push(dia);
    } else {
      trechos.push([dia]);
    }
  }
  const partes = trechos.flatMap((trecho) =>
    trecho.length >= 3 ? [`${curto(trecho[0])} a ${curto(trecho[trecho.length - 1])}`] : trecho.map(curto),
  );
  return partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`;
}

/**
 * Próxima abertura a partir de agora: "Abrimos hoje às 18h", "Abrimos amanhã às 18h",
 * "Abrimos sábado às 18h". Vazio se nenhum dia está configurado.
 */
export function proximaAbertura(horarios: HorarioDia[], agora = new Date()): string {
  if (horarios.length === 0) {
    return '';
  }
  const hojeIso = agora.getDay() === 0 ? 7 : agora.getDay();
  const horaAgora = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
  for (let distancia = 0; distancia <= 7; distancia++) {
    const dia = ((hojeIso - 1 + distancia) % 7) + 1;
    const horario = horarios.find((item) => item.dia === dia);
    if (!horario || (distancia === 0 && horario.abreAs <= horaAgora)) {
      continue;
    }
    const quando = distancia === 0 ? 'hoje' : distancia === 1 ? 'amanhã' : DIAS_DA_SEMANA[dia - 1].nome.toLowerCase();
    return `Abrimos ${quando} às ${horaCurta(horario.abreAs)}`;
  }
  return '';
}
