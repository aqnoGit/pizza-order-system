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

/** Junta dias seguidos com o mesmo horário: ["Ter a Qui, das 18h às 23h", "Sex e Sáb, das 18h às 0h30"]. */
export function gruposDeHorario(horarios: HorarioDia[]): string[] {
  const ordenados = [...horarios].sort((a, b) => a.dia - b.dia);
  const grupos: { dias: number[]; abreAs: string; fechaAs: string }[] = [];
  for (const horario of ordenados) {
    const ultimo = grupos[grupos.length - 1];
    const seguido = ultimo && ultimo.dias[ultimo.dias.length - 1] === horario.dia - 1;
    if (seguido && ultimo.abreAs === horario.abreAs && ultimo.fechaAs === horario.fechaAs) {
      ultimo.dias.push(horario.dia);
    } else {
      grupos.push({ dias: [horario.dia], abreAs: horario.abreAs, fechaAs: horario.fechaAs });
    }
  }
  return grupos
    .map((grupo) => {
      const dias =
        grupo.dias.length === 7
          ? 'Todos os dias'
          : grupo.dias.length === 1
            ? curto(grupo.dias[0])
            : `${curto(grupo.dias[0])} ${grupo.dias.length === 2 ? 'e' : 'a'} ${curto(grupo.dias[grupo.dias.length - 1])}`;
      return `${dias}, das ${horaCurta(grupo.abreAs)} às ${horaCurta(grupo.fechaAs)}`;
    });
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
