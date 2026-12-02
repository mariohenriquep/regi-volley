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
    demo: {
      title: 'See it in action',
      intro:
        'Try it: these are small versions of the real screens. Each tap shows the API call behind it.',
      tabsLabel: 'What RegiVolley does',
      apiLabel: 'API call',
      reset: 'Start again',
      tabs: {
        book: {
          title: 'Book a session',
          body: 'See the week, book a seat, cancel up to the deadline. Credits are counted for you.',
        },
        waitlist: {
          title: 'Fair waitlist',
          body: 'A seat frees up: the next in line is confirmed and told by email.',
        },
        coach: {
          title: 'Coach’s roster',
          body: 'Who is coming, and who showed up: attendance in one tap.',
        },
        events: {
          title: 'Public events',
          body: 'Tournaments and get-togethers of every association, by district.',
        },
      },
      book: {
        day: 'Tuesday',
        time: '20:00 – 21:30',
        group: 'Intermediate · Mixed',
        venue: 'Municipal sports hall',
        seats: (free: number) => `${String(free)} of 14 seats free`,
        credits: (left: number) => `${String(left)} credits left in your plan`,
        book: 'Book',
        cancel: 'Cancel booking',
        booked: 'You’re booked',
        cancelled: 'Booking cancelled, credit returned',
      },
      waitlist: {
        full: 'Full · 14 of 14',
        queue: 'Waitlist',
        empty: 'Nobody waiting',
        someoneCancels: 'A player cancels',
        promoted: (name: string) => `${name} moved up: confirmed, email sent`,
        result: (name: string) => `${name} promoted`,
      },
      coach: {
        session: 'Thursday 19:00 · Beginners',
        present: (count: number, total: number) => `${String(count)} of ${String(total)} present`,
        mark: (name: string) => `${name} was present`,
      },
      events: {
        district: 'District',
        found: (count: number) => `${String(count)} ${count === 1 ? 'event' : 'events'}`,
        items: {
          winter: 'Winter mixed tournament',
          beach: 'Indoor 4x4 get-together',
          kids: 'Youth volleyball day',
          masters: 'Masters cup',
        },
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
    demo: {
      title: 'Veja como funciona',
      intro:
        'Experimente: são versões pequenas dos ecrãs reais. Cada toque mostra o pedido à API que está por trás.',
      tabsLabel: 'O que o RegiVolley faz',
      apiLabel: 'Pedido à API',
      reset: 'Recomeçar',
      tabs: {
        book: {
          title: 'Marcar uma sessão',
          body: 'Veja a semana, marque o lugar, cancele até ao prazo. Os créditos são contados por si.',
        },
        waitlist: {
          title: 'Lista de espera justa',
          body: 'Um lugar fica livre: o seguinte na fila fica confirmado e recebe um email.',
        },
        coach: {
          title: 'Lista do treinador',
          body: 'Quem vem e quem apareceu: presenças num toque.',
        },
        events: {
          title: 'Eventos públicos',
          body: 'Torneios e convívios de todas as associações, por distrito.',
        },
      },
      book: {
        day: 'Terça-feira',
        time: '20:00 – 21:30',
        group: 'Intermédio · Misto',
        venue: 'Pavilhão municipal',
        seats: (free: number) => `${String(free)} de 14 lugares livres`,
        credits: (left: number) => `${String(left)} créditos no seu plano`,
        book: 'Marcar',
        cancel: 'Cancelar marcação',
        booked: 'Está marcado',
        cancelled: 'Marcação cancelada, crédito devolvido',
      },
      waitlist: {
        full: 'Cheia · 14 de 14',
        queue: 'Lista de espera',
        empty: 'Ninguém em espera',
        someoneCancels: 'Um jogador cancela',
        promoted: (name: string) => `${name} subiu: confirmado, email enviado`,
        result: (name: string) => `${name} promovido`,
      },
      coach: {
        session: 'Quinta 19:00 · Iniciados',
        present: (count: number, total: number) => `${String(count)} de ${String(total)} presentes`,
        mark: (name: string) => `${name} esteve presente`,
      },
      events: {
        district: 'Distrito',
        found: (count: number) => `${String(count)} ${count === 1 ? 'evento' : 'eventos'}`,
        items: {
          winter: 'Torneio misto de inverno',
          beach: 'Convívio 4x4 de pavilhão',
          kids: 'Dia do voleibol jovem',
          masters: 'Taça de veteranos',
        },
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
