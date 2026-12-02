import type { Widen } from './widen';
import { accountEn } from './sections/account';
import { publicEn } from './sections/public';
import { memberEn } from './sections/member';
import { coachingEn } from './sections/coaching';
import { adminEn } from './sections/admin';
import { membersEn } from './sections/members';
import { paymentsEn } from './sections/payments';
import { setupEn } from './sections/setup';
import { landingEn } from './sections/landing';

/**
 * The English texts: the source catalogue. Plain strings, or functions where a text carries a value (counts take care
 * of their own plural). `pt.ts` must match this shape exactly; TypeScript fails the build when a key is missing.
 */
const plural = (count: number, one: string, other: string) =>
  `${String(count)} ${count === 1 ? one : other}`;

export const en = {
  common: {
    tryAgain: 'Try again',
    loading: 'Loading…',
    reference: (id: string) => `Reference: ${id}`,
    dismiss: 'Dismiss',
  },
  language: {
    /** The switch shows the other language, in that language. */
    switchTo: 'Português',
    switchLabel: 'Mudar para português',
  },
  nav: {
    main: 'Main',
    sections: 'Sections',
    sessions: 'Sessions',
    myPlan: 'My plan',
    history: 'History',
    coaching: 'Coaching',
    admin: 'Admin',
    account: 'Account',
    myAccount: 'My account',
    signOut: 'Sign out',
    signOutEverywhere: 'Sign out on all devices',
    events: 'Events',
    signIn: 'Sign in',
    registerAssociation: 'Register an association',
    volleyballEvents: 'Volleyball events',
    privacyPolicy: 'Privacy policy',
  },
  login: {
    title: 'Sign in',
    email: 'Email',
    password: 'Password',
    submit: 'Sign in',
    submitting: 'Signing in…',
    forgotPassword: 'Forgot password?',
    registerAssociation: 'Register an association',
    signOutFailed: 'Could not sign out on the server — try again.',
    // Development only (`npm run dev`): the quick sign-in with the API's seeded accounts.
    devQuickLogin: {
      title: 'Dev quick sign-in',
      hint: 'Seeded accounts of the API dev profile. Shown only by npm run dev.',
      admin: 'Sign in as Admin',
      coach: 'Sign in as Coach',
      member: 'Sign in as Member',
    },
  },
  notFound: {
    title: 'Page not found',
    body: 'This page does not exist.',
    home: 'Go to the home page',
  },
  routeError: {
    title: 'Something went wrong',
    body: 'The page could not be shown. Reload the app to try again.',
    reload: 'Reload the app',
  },
  update: {
    available:
      'A new version is available — reload when you are ready. Unsent input is lost on reload.',
    reload: 'Reload',
    later: 'Later',
  },
  errors: {
    generic: 'Something went wrong. Please try again.',
    network: 'Cannot reach the server. Check your connection and try again.',
    aLittleWhile: 'a little while',
    seconds: (n: number) => plural(n, 'second', 'seconds'),
    minutes: (n: number) => plural(n, 'minute', 'minutes'),
    hours: (n: number) => plural(n, 'hour', 'hours'),
    rateLimited: (wait: string) => `Too many attempts. Please wait ${wait} and try again.`,
    fieldNotValid: 'Check this field.',
    someNotValid: 'Some of the information is not valid. Check it and try again.',
  },
  ...memberEn,
  ...accountEn,
  ...publicEn,
  ...coachingEn,
  ...adminEn,
  ...membersEn,
  ...paymentsEn,
  ...setupEn,
  ...landingEn,
  form: {
    checkTheFollowing: 'Please check the following:',
    datePlaceholder: 'dd/mm/yyyy',
    dateHint: 'Day/month/year, for example 25/12/2026.',
    wholeNumber: (min: number, max: number) =>
      `Enter a whole number from ${String(min)} to ${String(max)}.`,
  },
};

/** The shape every language provides: the English catalogue with its strings widened to `string`. */
export type Catalog = Widen<typeof en>;
