import type { Widen } from '../widen';

const plural = (count: number, one: string, other: string) =>
  `${String(count)} ${count === 1 ? one : other}`;

/** Texts of the staff's screens: the week of sessions, the roster and attendance, cancelling, seats and moving a session. */
export const coachingEn = {
  coaching: {
    title: 'Coaching',
    notStaff: 'Coaching is for coaches and administrators.',
    loading: 'Loading sessions',
    none: 'No sessions this week',
    noneHint: 'Try another week, or check back later.',
    previousWeek: 'Previous week',
    nextWeek: 'Next week',
    thisWeek: 'This week · ',
    untitled: 'Training session',
    sessionLabel: (group: string, day: string, time: string) => `${group}, ${day} at ${time}`,
    attendanceLine: (attended: number, noShow: number, unmarked: number) =>
      `${String(attended)} attended · ${String(noShow)} no-show · ${String(unmarked)} to mark`,
    extra: 'Extra',
    moved: 'Moved',
    status: { SCHEDULED: 'Scheduled', COMPLETED: 'Completed', CANCELLED: 'Cancelled' },
    confirmedOf: (confirmed: number, capacity: number) =>
      `${String(confirmed)} of ${String(capacity)} confirmed`,
    onWaitlist: (n: number) => `${String(n)} on the waitlist`,
    markAttendance: 'Mark attendance',
    roster: 'Roster',
    changeSeats: 'Change seats',
    changeTime: 'Change time',
    cancelSession: 'Cancel session',
  },
  roster: {
    title: 'Roster',
    loading: 'Loading the roster',
    back: 'Back to Coaching',
    seats: (taken: number, capacity: number) => `Seats · ${String(taken)} of ${String(capacity)}`,
    markEveryone: 'Mark everyone as attended',
    nobody: 'Nobody holds a seat.',
    mark: { CONFIRMED: 'Booked', ATTENDED: 'Attended', NO_SHOW: 'No-show' },
    saving: 'Saving…',
    save: 'Save attendance',
    saveCount: (n: number) => `Save attendance (${String(n)})`,
    notStarted: 'Attendance can be marked once the session has started.',
    complete: 'Attendance is complete.',
    waitlist: 'Waitlist',
    waitlistCount: (n: number) => `Waitlist · ${String(n)}`,
  },
  cancelSession: {
    title: 'Cancel this session?',
    reason: 'Reason',
    reasonRequired: 'Enter the reason the members will be told.',
    keep: 'Keep session',
    cancelling: 'Cancelling…',
    cancel: 'Cancel session',
    nobodyBooked: 'Nobody has booked this session, so no one will be notified.',
    willBeNotified: (n: number) =>
      n === 1
        ? '1 member will be notified and their credit refunded.'
        : `${String(n)} members will be notified and their credits refunded.`,
    done: (bookings: number, credits: number) =>
      `Session cancelled. ${plural(bookings, 'booking was', 'bookings were')} cancelled and ${plural(credits, 'credit', 'credits')} refunded.`,
  },
  seats: {
    title: 'Change the seats',
    invalid: (min: number, max: number) =>
      `Enter a whole number from ${String(min)} to ${String(max)}.`,
    waiting: (n: number) => (n > 0 ? `${String(n)} waiting` : 'nobody is waiting'),
    explain: (waiting: string, confirmed: number) =>
      `Raising the seats moves people up from the waitlist (${waiting}). ${String(confirmed)} confirmed now.`,
    label: 'Seats',
    notNow: 'Not now',
    saving: 'Saving…',
    save: 'Save seats',
    done: (capacity: number, promoted: number) =>
      promoted === 0
        ? `Seats changed to ${String(capacity)}. Nobody moved up.`
        : `Seats changed to ${String(capacity)}. ${promoted === 1 ? '1 person moved' : `${String(promoted)} people moved`} up from the waitlist.`,
  },
  reschedule: {
    title: 'Change the time',
    now: (when: string) => `Now ${when}`,
    save: 'Save time',
    saving: 'Saving…',
    nobodyBooked: 'Nobody has booked this session yet.',
    told: (n: number) =>
      `Bookings stay as they are. ${n === 1 ? 'The 1 member' : `The ${String(n)} members`} booked or waiting will be emailed the new time.`,
    done: (when: string | undefined) =>
      `Session moved${when ? ` to ${when}` : ''}. Everyone booked or waiting was emailed the new time.`,
    date: 'Date',
    startTime: 'Start time',
    lisbonTime: 'Lisbon time.',
    minutes: 'Length in minutes',
    enterDate: 'Enter the date',
    enterTime: 'Enter the start time',
  },
  attendance: {
    attended: 'Attended',
    noShow: 'No-show',
    saved: (attended: number, noShow: number, warned: number) => {
      const head = `Attendance saved: ${String(attended)} attended, ${String(noShow)} no-show.`;
      if (warned === 0) return head;
      return `${head} ${plural(warned, 'member reached', 'members reached')} the no-show limit and ${warned === 1 ? 'was' : 'were'} warned.`;
    },
  },
};

const pluralPt = plural;

export const coachingPt: Widen<typeof coachingEn> = {
  coaching: {
    title: 'Treinos',
    notStaff: 'Os treinos são para treinadores e administradores.',
    loading: 'A carregar as sessões',
    none: 'Não há sessões nesta semana',
    noneHint: 'Experimente outra semana ou volte mais tarde.',
    previousWeek: 'Semana anterior',
    nextWeek: 'Semana seguinte',
    thisWeek: 'Esta semana · ',
    untitled: 'Sessão de treino',
    sessionLabel: (group: string, day: string, time: string) => `${group}, ${day} às ${time}`,
    attendanceLine: (attended: number, noShow: number, unmarked: number) =>
      `${String(attended)} ${attended === 1 ? 'presente' : 'presentes'} · ${String(noShow)} ${noShow === 1 ? 'falta' : 'faltas'} · ${String(unmarked)} por marcar`,
    extra: 'Extra',
    moved: 'Alterada',
    status: { SCHEDULED: 'Agendada', COMPLETED: 'Concluída', CANCELLED: 'Cancelada' },
    confirmedOf: (confirmed: number, capacity: number) =>
      `${String(confirmed)} de ${String(capacity)} ${confirmed === 1 ? 'confirmado' : 'confirmados'}`,
    onWaitlist: (n: number) => `${String(n)} em lista de espera`,
    markAttendance: 'Marcar presenças',
    roster: 'Inscritos',
    changeSeats: 'Alterar lugares',
    changeTime: 'Alterar hora',
    cancelSession: 'Cancelar sessão',
  },
  roster: {
    title: 'Inscritos',
    loading: 'A carregar os inscritos',
    back: 'Voltar a Treinos',
    seats: (taken: number, capacity: number) => `Lugares · ${String(taken)} de ${String(capacity)}`,
    markEveryone: 'Marcar todos como presentes',
    nobody: 'Ninguém tem lugar.',
    mark: { CONFIRMED: 'Reservado', ATTENDED: 'Presente', NO_SHOW: 'Faltou' },
    saving: 'A guardar…',
    save: 'Guardar presenças',
    saveCount: (n: number) => `Guardar presenças (${String(n)})`,
    notStarted: 'As presenças podem ser marcadas quando a sessão começar.',
    complete: 'As presenças estão completas.',
    waitlist: 'Lista de espera',
    waitlistCount: (n: number) => `Lista de espera · ${String(n)}`,
  },
  cancelSession: {
    title: 'Cancelar esta sessão?',
    reason: 'Motivo',
    reasonRequired: 'Indique o motivo que vai ser comunicado aos membros.',
    keep: 'Manter sessão',
    cancelling: 'A cancelar…',
    cancel: 'Cancelar sessão',
    nobodyBooked: 'Ninguém reservou esta sessão, por isso ninguém vai ser avisado.',
    willBeNotified: (n: number) =>
      n === 1
        ? '1 membro vai ser avisado e o seu crédito devolvido.'
        : `${String(n)} membros vão ser avisados e os seus créditos devolvidos.`,
    done: (bookings: number, credits: number) =>
      `Sessão cancelada. ${pluralPt(bookings, 'reserva cancelada', 'reservas canceladas')} e ${pluralPt(credits, 'crédito devolvido', 'créditos devolvidos')}.`,
  },
  seats: {
    title: 'Alterar os lugares',
    invalid: (min: number, max: number) =>
      `Indique um número inteiro de ${String(min)} a ${String(max)}.`,
    waiting: (n: number) => (n > 0 ? `${String(n)} à espera` : 'ninguém está à espera'),
    explain: (waiting: string, confirmed: number) =>
      `Ao aumentar os lugares, quem está na lista de espera passa a ter lugar (${waiting}). ${String(confirmed)} ${confirmed === 1 ? 'confirmado' : 'confirmados'} agora.`,
    label: 'Lugares',
    notNow: 'Agora não',
    saving: 'A guardar…',
    save: 'Guardar lugares',
    done: (capacity: number, promoted: number) =>
      promoted === 0
        ? `Lugares alterados para ${String(capacity)}. Ninguém saiu da lista de espera.`
        : `Lugares alterados para ${String(capacity)}. ${promoted === 1 ? '1 pessoa saiu' : `${String(promoted)} pessoas saíram`} da lista de espera.`,
  },
  reschedule: {
    title: 'Alterar a hora',
    now: (when: string) => `Agora: ${when}`,
    save: 'Guardar hora',
    saving: 'A guardar…',
    nobodyBooked: 'Ainda ninguém reservou esta sessão.',
    told: (n: number) =>
      `As reservas mantêm-se. ${n === 1 ? 'O membro' : `Os ${String(n)} membros`} com reserva ou em lista de espera ${n === 1 ? 'vai receber' : 'vão receber'} a nova hora por email.`,
    done: (when: string | undefined) =>
      `Sessão alterada${when ? ` para ${when}` : ''}. Quem tinha reserva ou estava em lista de espera recebeu a nova hora por email.`,
    date: 'Data',
    startTime: 'Hora de início',
    lisbonTime: 'Hora de Lisboa.',
    minutes: 'Duração em minutos',
    enterDate: 'Indique a data',
    enterTime: 'Indique a hora de início',
  },
  attendance: {
    attended: 'Presente',
    noShow: 'Faltou',
    saved: (attended: number, noShow: number, warned: number) => {
      const head = `Presenças guardadas: ${pluralPt(attended, 'presente', 'presentes')}, ${pluralPt(noShow, 'falta', 'faltas')}.`;
      if (warned === 0) return head;
      return `${head} ${pluralPt(warned, 'membro atingiu', 'membros atingiram')} o limite de faltas e ${warned === 1 ? 'foi avisado' : 'foram avisados'}.`;
    },
  },
};
