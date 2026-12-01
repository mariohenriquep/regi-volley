import type { Widen } from '../widen';

/** Texts of the member screens: sessions, booking, cancelling, My plan, History. */
const count = (n: number, one: string, other: string) => `${String(n)} ${n === 1 ? one : other}`;

export const memberEn = {
  schedule: {
    days: {
      MONDAY: 'Monday',
      TUESDAY: 'Tuesday',
      WEDNESDAY: 'Wednesday',
      THURSDAY: 'Thursday',
      FRIDAY: 'Friday',
      SATURDAY: 'Saturday',
      SUNDAY: 'Sunday',
    },
  },
  sessions: {
    title: 'Sessions',
    week: 'Week',
    previousWeek: 'Previous week',
    nextWeek: 'Next week',
    thisWeek: 'This week · ',
    loading: 'Loading sessions',
    none: 'No sessions this week',
    noneHint: 'Try another week, or check back later.',
    confirmed: "You're confirmed",
    waitlisted: "You're on the waitlist",
    full: 'Full',
    seatsFree: (free: number, capacity: number) =>
      `${String(free)} of ${String(capacity)} seats free`,
    onWaitlist: (n: number) => `${String(n)} on the waitlist`,
    waitlistPosition: (n: number) => `You're number ${String(n)} on the waitlist`,
    bookingOpens: (when: string) => `Booking opens ${when}`,
    book: 'Book',
    cancel: 'Cancel',
    /** What a screen reader hears after "Book" / "Cancel": which session. */
    sessionLabel: (group: string, day: string, time: string) => `${group}, ${day} at ${time}`,
    bookTitle: 'Book this session?',
    fullJoinWaitlist:
      "This session is full. You'll join the waitlist and move up if a seat frees up.",
    seeMyPlan: 'See my plan',
    notNow: 'Not now',
    confirmBooking: 'Confirm booking',
    booking: 'Booking…',
    cancelTitle: 'Cancel your booking?',
    keepBooking: 'Keep booking',
    cancelBooking: 'Cancel booking',
    cancelling: 'Cancelling…',
    bookedWaitlisted: "The session was full. You're on the waitlist.",
    bookedWaitlistedAt: (n: number) =>
      `The session was full. You're number ${String(n)} on the waitlist.`,
    bookedConfirmed: "You're booked and confirmed.",
    cancelledLate: 'Booking cancelled late, so it counts as a used session.',
    cancelledRefunded: 'Booking cancelled. It was free and your credit was given back.',
    cancelledFree: 'Booking cancelled. It was free.',
    promotedOne: 'Someone on the waitlist took your seat.',
    promotedMany: (n: number) => `${String(n)} people on the waitlist moved up.`,
    waitlistCancelFree: 'Cancelling a place on the waitlist is always free.',
    cancelFreeUntil: (until: string) =>
      `Cancelling now is free. You can cancel for free until ${until}.`,
    cancelLate: (until: string) =>
      `Cancelling now counts as a used session (late). Free cancellation ended ${until}.`,
    creditMayIfSeat: 'A credit may be used if you get a seat.',
    creditMay: 'This may use 1 credit from your plan.',
    creditOnlyIfSeat: 'A credit is used only if you get a seat.',
    creditUse: (left: number) => `You'll use 1 credit (${String(left)} left).`,
    advice: {
      PAYMENT_OVERDUE: 'Contact your association to settle the payment, then try again.',
      NO_BALANCE: 'You have no sessions left on your plan. Ask your association about a new one.',
      NO_VALID_SUBSCRIPTION:
        'You need a plan that is valid on the day of the session. Ask your association to assign one.',
      PLAN_LEVEL_NOT_ALLOWED: "Your plan doesn't cover this group's levels.",
      LEVEL_NOT_ALLOWED:
        'This group is for other levels. Ask your coach or association if your level should change.',
      MEMBER_INACTIVE: 'Contact your association about your membership.',
      BOOKING_NOT_OPEN: 'Come back when booking opens.',
      BOOKING_CLOSED: 'Booking for this session is over.',
      OVERLAP: 'Cancel your other booking first if you would rather play this session.',
      SESSION_NOT_SCHEDULED: "This session isn't available any more.",
      DUPLICATE_BOOKING: 'You already have a booking in this session.',
      COACH_OF_SESSION: "You coach this session, so you can't book it as a player.",
      CANCELLATION_CLOSED: "It's too late to cancel this booking.",
    },
  },
  plan: {
    title: 'My plan',
    loading: 'Loading your plan',
    types: {
      MONTHLY_UNLIMITED: 'Monthly, unlimited',
      MONTHLY_N_PER_WEEK: 'Monthly, a fixed number of sessions a week',
      PACK: 'Pack of credits',
      SINGLE_SESSION: 'Single session',
    },
    payment: { PAID: 'Paid', PENDING: 'Payment pending', OVERDUE: 'Overdue' },
    unlimited: 'Unlimited sessions',
    sessionsLeftThisWeek: (n: number) => `${count(n, 'session', 'sessions')} left this week`,
    creditsLeft: (n: number) => `${count(n, 'credit', 'credits')} left`,
    none: 'You have no current plan',
    noneHint: 'Ask your association to assign you one, then you can book.',
    startsOn: (day: string) => `Starts on ${day}`,
    overdue: "You can't book while your payment is overdue — contact your association.",
  },
  history: {
    title: 'History',
    loading: 'Loading your history',
    status: {
      ATTENDED: 'Attended',
      NO_SHOW: 'No-show',
      CONFIRMED: 'Confirmed',
      WAITLISTED: 'Waitlisted',
    },
    noShowsThisMonth: (n: number, limit: number) =>
      `${String(n)} of ${String(limit)} no-shows this month`,
    limitReached: (n: number, limit: number) =>
      `You've reached this month's no-show limit (${String(n)} of ${String(limit)}).`,
    limitNear: (n: number, limit: number) =>
      `You're close to this month's no-show limit (${String(n)} of ${String(limit)}).`,
    cancelInTime: 'Please cancel in time when you cannot come.',
    none: 'No sessions in the last 3 months',
    noneHint: 'Sessions you book will show up here.',
  },
};

export const memberPt: Widen<typeof memberEn> = {
  schedule: {
    days: {
      MONDAY: 'Segunda-feira',
      TUESDAY: 'Terça-feira',
      WEDNESDAY: 'Quarta-feira',
      THURSDAY: 'Quinta-feira',
      FRIDAY: 'Sexta-feira',
      SATURDAY: 'Sábado',
      SUNDAY: 'Domingo',
    },
  },
  sessions: {
    title: 'Sessões',
    week: 'Semana',
    previousWeek: 'Semana anterior',
    nextWeek: 'Semana seguinte',
    thisWeek: 'Esta semana · ',
    loading: 'A carregar as sessões',
    none: 'Não há sessões esta semana',
    noneHint: 'Experimente outra semana ou volte mais tarde.',
    confirmed: 'Reserva confirmada',
    waitlisted: 'Em lista de espera',
    full: 'Cheia',
    seatsFree: (free: number, capacity: number) =>
      `${String(free)} de ${String(capacity)} ${free === 1 ? 'lugar livre' : 'lugares livres'}`,
    onWaitlist: (n: number) => `${String(n)} em lista de espera`,
    waitlistPosition: (n: number) => `É o número ${String(n)} da lista de espera`,
    bookingOpens: (when: string) => `As reservas abrem ${when}`,
    book: 'Reservar',
    cancel: 'Cancelar',
    sessionLabel: (group: string, day: string, time: string) => `${group}, ${day} às ${time}`,
    bookTitle: 'Reservar esta sessão?',
    fullJoinWaitlist:
      'Esta sessão está cheia. Fica em lista de espera e sobe se um lugar ficar livre.',
    seeMyPlan: 'Ver o meu plano',
    notNow: 'Agora não',
    confirmBooking: 'Confirmar reserva',
    booking: 'A reservar…',
    cancelTitle: 'Cancelar a reserva?',
    keepBooking: 'Manter a reserva',
    cancelBooking: 'Cancelar reserva',
    cancelling: 'A cancelar…',
    bookedWaitlisted: 'A sessão estava cheia. Ficou em lista de espera.',
    bookedWaitlistedAt: (n: number) =>
      `A sessão estava cheia. É o número ${String(n)} da lista de espera.`,
    bookedConfirmed: 'Reserva feita e confirmada.',
    cancelledLate: 'Reserva cancelada fora de prazo, por isso conta como sessão usada.',
    cancelledRefunded: 'Reserva cancelada. Foi grátis e o crédito foi devolvido.',
    cancelledFree: 'Reserva cancelada. Foi grátis.',
    promotedOne: 'Alguém da lista de espera ficou com o seu lugar.',
    promotedMany: (n: number) => `${String(n)} pessoas da lista de espera subiram.`,
    waitlistCancelFree: 'Sair da lista de espera é sempre grátis.',
    cancelFreeUntil: (until: string) =>
      `Cancelar agora é grátis. Pode cancelar sem custo até ${until}.`,
    cancelLate: (until: string) =>
      `Cancelar agora conta como sessão usada (fora de prazo). O cancelamento grátis terminou ${until}.`,
    creditMayIfSeat: 'Pode ser usado um crédito se conseguir lugar.',
    creditMay: 'Isto pode usar 1 crédito do seu plano.',
    creditOnlyIfSeat: 'Só é usado um crédito se conseguir lugar.',
    creditUse: (left: number) => `Vai usar 1 crédito (restam ${String(left)}).`,
    advice: {
      PAYMENT_OVERDUE: 'Fale com a sua associação para regularizar o pagamento e tente de novo.',
      NO_BALANCE: 'Já não tem sessões no seu plano. Peça um novo à sua associação.',
      NO_VALID_SUBSCRIPTION:
        'Precisa de um plano válido no dia da sessão. Peça à sua associação que lhe atribua um.',
      PLAN_LEVEL_NOT_ALLOWED: 'O seu plano não inclui os níveis deste grupo.',
      LEVEL_NOT_ALLOWED:
        'Este grupo é para outros níveis. Fale com o treinador ou a associação se o seu nível deve mudar.',
      MEMBER_INACTIVE: 'Fale com a sua associação sobre a sua inscrição.',
      BOOKING_NOT_OPEN: 'Volte quando as reservas abrirem.',
      BOOKING_CLOSED: 'As reservas para esta sessão já terminaram.',
      OVERLAP: 'Cancele primeiro a outra reserva se preferir jogar nesta sessão.',
      SESSION_NOT_SCHEDULED: 'Esta sessão já não está disponível.',
      DUPLICATE_BOOKING: 'Já tem uma reserva nesta sessão.',
      COACH_OF_SESSION: 'Orienta esta sessão, por isso não a pode reservar para jogar.',
      CANCELLATION_CLOSED: 'Já é tarde para cancelar esta reserva.',
    },
  },
  plan: {
    title: 'O meu plano',
    loading: 'A carregar o seu plano',
    types: {
      MONTHLY_UNLIMITED: 'Mensal, ilimitado',
      MONTHLY_N_PER_WEEK: 'Mensal, um número fixo de sessões por semana',
      PACK: 'Pacote de créditos',
      SINGLE_SESSION: 'Sessão avulsa',
    },
    payment: { PAID: 'Pago', PENDING: 'Pagamento pendente', OVERDUE: 'Em atraso' },
    unlimited: 'Sessões ilimitadas',
    sessionsLeftThisWeek: (n: number) =>
      n === 1 ? 'Resta 1 sessão esta semana' : `Restam ${String(n)} sessões esta semana`,
    creditsLeft: (n: number) => (n === 1 ? 'Resta 1 crédito' : `Restam ${String(n)} créditos`),
    none: 'Não tem nenhum plano atual',
    noneHint: 'Peça à sua associação que lhe atribua um para poder reservar.',
    startsOn: (day: string) => `Começa a ${day}`,
    overdue: 'Não pode reservar enquanto o pagamento estiver em atraso. Fale com a sua associação.',
  },
  history: {
    title: 'Histórico',
    loading: 'A carregar o seu histórico',
    status: {
      ATTENDED: 'Presente',
      NO_SHOW: 'Falta',
      CONFIRMED: 'Confirmada',
      WAITLISTED: 'Em lista de espera',
    },
    noShowsThisMonth: (n: number, limit: number) =>
      `${String(n)} de ${String(limit)} faltas este mês`,
    limitReached: (n: number, limit: number) =>
      `Atingiu o limite de faltas deste mês (${String(n)} de ${String(limit)}).`,
    limitNear: (n: number, limit: number) =>
      `Está perto do limite de faltas deste mês (${String(n)} de ${String(limit)}).`,
    cancelInTime: 'Cancele a tempo quando não puder vir.',
    none: 'Sem sessões nos últimos 3 meses',
    noneHint: 'As sessões que reservar aparecem aqui.',
  },
};
