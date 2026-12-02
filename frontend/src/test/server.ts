import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { meAs } from './fixtures';

/**
 * The network layer of every unit test: handlers are added per test with `server.use(...)`. The defaults are
 * `GET /me` answering a plain member (the shell reads the roles from it to decide whether to show the Coaching section,
 * so a test of a coach or an administrator overrides it with `meAs('COACH')`), and the member's own profile and an empty
 * plan, which the home dashboard reads next to the week.
 */
export const server = setupServer(
  meAs('MEMBER'),
  http.get('/api/v1/me/profile', () =>
    HttpResponse.json({ name: 'Ana Silva', email: 'ana@example.org', phone: '' }),
  ),
  http.get('/api/v1/me/plan', () => HttpResponse.json({ asOf: '2026-07-15', subscriptions: [] })),
);
