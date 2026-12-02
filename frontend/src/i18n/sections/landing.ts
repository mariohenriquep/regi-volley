import type { Widen } from '../widen';

/** Texts of the landing page (what RegiVolley is, sign in or register) and of the theme choice in the top bar. */
export const landingEn = {
  landing: {
    pageTitle: 'Welcome',
    eyebrow: 'For amateur indoor volleyball associations',
    title: 'Every training session, booked in a tap.',
    lead: 'RegiVolley replaces the group-chat roll call: members book each session, the waitlist moves on its own and the coach knows who is coming.',
    signIn: 'Sign in',
    register: 'Register your association',
    memberHint: 'A member? Ask your association for its join link.',
    seeEvents: 'See volleyball events',
    preview: {
      label: 'Preview of a session card',
      day: 'Tuesday',
      time: '20:00 – 21:30',
      group: 'Intermediate · Mixed',
      venue: 'Municipal sports hall',
      seats: '3 of 14 seats free',
      booked: 'You’re booked',
      waitlist: 'Waitlist: 2',
    },
    featuresTitle: 'Made for how clubs really train',
    features: {
      book: {
        title: 'Book session by session',
        body: 'Members see the week and book only the sessions they will make, up to the cancellation deadline.',
      },
      waitlist: {
        title: 'A fair waitlist',
        body: 'When a seat frees up, the next in line gets it and is told by email. No one has to chase anyone.',
      },
      plans: {
        title: 'Plans and credits',
        body: 'Monthly plans or session packs: the app counts the credits and the payments for you.',
      },
      coach: {
        title: 'The coach’s roster',
        body: 'Coaches see who booked, mark attendance and add an extra session or move one.',
      },
      events: {
        title: 'Public events',
        body: 'Tournaments and get-togethers of every association, found by district and by date.',
      },
      anywhere: {
        title: 'On any phone',
        body: 'Install it like an app, in English or Portuguese, in light or dark mode.',
      },
    },
    stepsTitle: 'Up and running in three steps',
    steps: {
      register: {
        title: 'Register the association',
        body: 'Add your levels, venues, training groups and plans.',
      },
      join: {
        title: 'Members ask to join',
        body: 'Share your association’s link; an administrator accepts each request.',
      },
      play: {
        title: 'Book and play',
        body: 'Every week, members book their seats and the coach sees the roster.',
      },
    },
    ctaTitle: 'Ready for the next session?',
    ctaBody: 'Sign in if you already have an account, or register your association.',
  },
  theme: {
    label: 'Theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
  },
};

export const landingPt: Widen<typeof landingEn> = {
  landing: {
    pageTitle: 'Bem-vindo',
    eyebrow: 'Para associações de voleibol amador de pavilhão',
    title: 'Cada treino, marcado num toque.',
    lead: 'O RegiVolley substitui a chamada no grupo de mensagens: os membros marcam cada sessão, a lista de espera avança sozinha e o treinador sabe quem vem.',
    signIn: 'Entrar',
    register: 'Registar a associação',
    memberHint: 'É membro? Peça à sua associação o link de adesão.',
    seeEvents: 'Ver eventos de voleibol',
    preview: {
      label: 'Pré-visualização de um cartão de sessão',
      day: 'Terça-feira',
      time: '20:00 – 21:30',
      group: 'Intermédio · Misto',
      venue: 'Pavilhão municipal',
      seats: '3 de 14 lugares livres',
      booked: 'Está marcado',
      waitlist: 'Lista de espera: 2',
    },
    featuresTitle: 'Feito para a forma como os clubes treinam',
    features: {
      book: {
        title: 'Marcar sessão a sessão',
        body: 'Os membros veem a semana e marcam só as sessões a que vão, até ao prazo de cancelamento.',
      },
      waitlist: {
        title: 'Uma lista de espera justa',
        body: 'Quando um lugar fica livre, o seguinte na fila fica com ele e recebe um email. Ninguém tem de andar atrás de ninguém.',
      },
      plans: {
        title: 'Planos e créditos',
        body: 'Planos mensais ou pacotes de sessões: a app conta os créditos e os pagamentos por si.',
      },
      coach: {
        title: 'A lista do treinador',
        body: 'Os treinadores veem quem marcou, registam presenças e acrescentam ou mudam uma sessão.',
      },
      events: {
        title: 'Eventos públicos',
        body: 'Torneios e convívios de todas as associações, por distrito e por data.',
      },
      anywhere: {
        title: 'Em qualquer telemóvel',
        body: 'Instale-a como uma app, em português ou inglês, em modo claro ou escuro.',
      },
    },
    stepsTitle: 'A funcionar em três passos',
    steps: {
      register: {
        title: 'Registe a associação',
        body: 'Acrescente os níveis, os pavilhões, os grupos de treino e os planos.',
      },
      join: {
        title: 'Os membros pedem adesão',
        body: 'Partilhe o link da associação; um administrador aceita cada pedido.',
      },
      play: {
        title: 'Marcar e jogar',
        body: 'Todas as semanas, os membros marcam o lugar e o treinador vê a lista.',
      },
    },
    ctaTitle: 'Pronto para a próxima sessão?',
    ctaBody: 'Entre se já tem conta, ou registe a sua associação.',
  },
  theme: {
    label: 'Tema',
    light: 'Claro',
    dark: 'Escuro',
    system: 'Sistema',
  },
};
