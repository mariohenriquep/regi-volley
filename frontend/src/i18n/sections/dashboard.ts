import type { Widen } from '../widen';

/** Texts of the home dashboard (issue #126): the next booking, the plan in a line, and a shortcut to every feature. */
export const dashboardEn = {
  dashboard: {
    title: 'Home',
    hello: (name: string) => (name ? `Hello, ${name}` : 'Hello'),
    lead: 'Everything you can do in RegiVolley, one tap away.',
    nextUp: 'Next up',
    nextLoading: 'Loading your next session',
    nothingBooked: 'You have no session booked for the next two weeks.',
    bookNow: 'Book a session',
    openSession: 'Open the session',
    yourPlan: 'Your plan',
    planLoading: 'Loading your plan',
    seePlan: 'See my plan',
    forYou: 'For you',
    coaching: 'Coaching',
    administration: 'Administration',
    allAdmin: 'All administration screens',
    features: {
      sessions: { title: 'Sessions', hint: 'Book or cancel this week’s training sessions.' },
      plan: { title: 'My plan', hint: 'Your subscription, credits and payment.' },
      history: { title: 'History', hint: 'The sessions you booked and attended.' },
      events: { title: 'Events', hint: 'Tournaments and open days near you.' },
      account: { title: 'My account', hint: 'Your details, password and data.' },
      coaching: {
        title: 'My sessions to coach',
        hint: 'Who is coming, attendance and the session’s message.',
      },
    },
  },
};

export const dashboardPt: Widen<typeof dashboardEn> = {
  dashboard: {
    title: 'Início',
    hello: (name: string) => (name ? `Olá, ${name}` : 'Olá'),
    lead: 'Tudo o que pode fazer no RegiVolley, à distância de um toque.',
    nextUp: 'A seguir',
    nextLoading: 'A carregar a sua próxima sessão',
    nothingBooked: 'Não tem nenhuma sessão marcada nas próximas duas semanas.',
    bookNow: 'Marcar uma sessão',
    openSession: 'Abrir a sessão',
    yourPlan: 'O seu plano',
    planLoading: 'A carregar o seu plano',
    seePlan: 'Ver o meu plano',
    forYou: 'Para si',
    coaching: 'Treinos',
    administration: 'Gestão',
    allAdmin: 'Todos os ecrãs de gestão',
    features: {
      sessions: { title: 'Sessões', hint: 'Marque ou cancele os treinos da semana.' },
      plan: { title: 'O meu plano', hint: 'A sua subscrição, créditos e pagamento.' },
      history: { title: 'Histórico', hint: 'As sessões que marcou e a que foi.' },
      events: { title: 'Eventos', hint: 'Torneios e dias abertos perto de si.' },
      account: { title: 'A minha conta', hint: 'Os seus dados, palavra-passe e privacidade.' },
      coaching: {
        title: 'Os meus treinos',
        hint: 'Quem vem, presenças e a mensagem da sessão.',
      },
    },
  },
};
