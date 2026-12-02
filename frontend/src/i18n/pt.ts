import type { Catalog } from './en';
import { accountPt } from './sections/account';
import { publicPt } from './sections/public';
import { memberPt } from './sections/member';
import { coachingPt } from './sections/coaching';
import { adminPt } from './sections/admin';
import { membersPt } from './sections/members';
import { paymentsPt } from './sections/payments';
import { setupPt } from './sections/setup';
import { landingPt } from './sections/landing';

/** Os textos em português europeu. A mesma forma que `en.ts`; a compilação falha se faltar uma chave. */
const plural = (count: number, one: string, other: string) =>
  `${String(count)} ${count === 1 ? one : other}`;

export const pt: Catalog = {
  common: {
    tryAgain: 'Tentar de novo',
    loading: 'A carregar…',
    reference: (id: string) => `Referência: ${id}`,
    dismiss: 'Fechar',
  },
  language: {
    switchTo: 'English',
    switchLabel: 'Switch to English',
  },
  nav: {
    main: 'Principal',
    sections: 'Secções',
    sessions: 'Sessões',
    myPlan: 'O meu plano',
    history: 'Histórico',
    coaching: 'Treinos',
    admin: 'Gestão',
    account: 'Conta',
    myAccount: 'A minha conta',
    signOut: 'Terminar sessão',
    signOutEverywhere: 'Terminar sessão em todos os dispositivos',
    events: 'Eventos',
    signIn: 'Entrar',
    registerAssociation: 'Registar uma associação',
    volleyballEvents: 'Eventos de voleibol',
    privacyPolicy: 'Política de privacidade',
  },
  login: {
    title: 'Entrar',
    email: 'Email',
    password: 'Palavra-passe',
    submit: 'Entrar',
    submitting: 'A entrar…',
    forgotPassword: 'Esqueceu-se da palavra-passe?',
    registerAssociation: 'Registar uma associação',
    signOutFailed: 'Não foi possível terminar a sessão no servidor. Tente de novo.',
    // Só em desenvolvimento (`npm run dev`): entrada rápida com as contas do seed da API.
    devQuickLogin: {
      title: 'Entrada rápida (dev)',
      hint: 'Contas do seed do perfil dev da API. Só aparece com npm run dev.',
      admin: 'Entrar como Admin',
      coach: 'Entrar como Treinador',
      member: 'Entrar como Membro',
    },
  },
  notFound: {
    title: 'Página não encontrada',
    body: 'Esta página não existe.',
    home: 'Ir para a página inicial',
  },
  routeError: {
    title: 'Algo correu mal',
    body: 'Não foi possível mostrar a página. Recarregue a app para tentar de novo.',
    reload: 'Recarregar a app',
  },
  update: {
    available:
      'Há uma nova versão disponível. Recarregue quando quiser; o que não foi enviado perde-se ao recarregar.',
    reload: 'Recarregar',
    later: 'Mais tarde',
  },
  errors: {
    generic: 'Algo correu mal. Tente de novo.',
    network: 'Não foi possível contactar o servidor. Verifique a ligação e tente de novo.',
    aLittleWhile: 'um pouco',
    seconds: (n: number) => plural(n, 'segundo', 'segundos'),
    minutes: (n: number) => plural(n, 'minuto', 'minutos'),
    hours: (n: number) => plural(n, 'hora', 'horas'),
    rateLimited: (wait: string) => `Demasiadas tentativas. Aguarde ${wait} e tente de novo.`,
    fieldNotValid: 'Verifique este campo.',
    someNotValid: 'Alguns dados não são válidos. Verifique-os e tente de novo.',
  },
  ...memberPt,
  ...accountPt,
  ...publicPt,
  ...coachingPt,
  ...adminPt,
  ...membersPt,
  ...paymentsPt,
  ...setupPt,
  ...landingPt,
  form: {
    checkTheFollowing: 'Verifique o seguinte:',
    datePlaceholder: 'dd/mm/aaaa',
    dateHint: 'Dia/mês/ano, por exemplo 25/12/2026.',
    wholeNumber: (min: number, max: number) =>
      `Indique um número inteiro de ${String(min)} a ${String(max)}.`,
  },
};
