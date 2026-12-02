# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

RegiVolley: session-by-session booking for amateur indoor volleyball associations. Product scope,
user stories (`US-xx`) and business rules (`RN-xx`) are in `docs/requirements.md` (PT-PT);
structural rules are in `docs/architecture.md`. Read both before a structural change. Code,
identifiers and technical docs are in English - the product docs in `docs/requirements.md` stay in PT-PT.
**User-facing text is bilingual** (English + European Portuguese, decided 30/11/2026): the frontend reads every
text from the catalogues in `frontend/src/i18n/` (`en.ts` is the source, `pt.ts` must match it; never a literal in a
component; screens not yet migrated are tracked in #106). The API answers its error messages in the request's
`Accept-Language` (English or Portuguese, `ApiMessageWebMapper`); emails go in each person's language, remembered from the
same header (`LanguagePreferenceStore`, templates in `resources/mail/` and `resources/mail/pt/`).

This project follows the conventions of `../../TaskManager/task-manager-api` (same stack, same
layering, same test style). When in doubt about an idiom, look there.

## Commands

The build enforces JDK 21 via Maven Toolchains - needs `~/.m2/toolchains.xml` (template:
`docs/toolchains.sample.xml`).

```bash
./mvnw test                                   # full suite (unit + integration + architecture)
./mvnw verify                                 # test + JaCoCo coverage gate (85% line/branch)
./mvnw test -Dtest=OnionArchitectureTest      # architecture rules only
./mvnw test -Dtest='BookingTest$Cancel#...'   # single method in a @Nested class
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev   # run the app (needs Postgres; `dev` = throwaway JWT key)
docker compose up -d                          # local Postgres for spring-boot:run
./mvnw cyclonedx:makeBom                      # CycloneDX SBOM -> target/regi-volley-sbom.json (CI only otherwise)
```

Testcontainers (`AbstractPostgresIntegrationTest`, `postgres:16-alpine`) needs Docker running.

Frontend (`frontend/`, Node 24 LTS; see README "Frontend" and docs/architecture.md section 15):

```bash
cd frontend && npm ci                         # exact lockfile install
npm run dev                                   # Vite on :5173, proxies /api to the API on :8080 (same origin)
npm test                                      # Vitest + Testing Library + MSW (no backend)
npm run lint && npm run typecheck && npm run build
npm run api:generate                          # regenerate src/api/schema.gen.ts after docs/api/openapi.json changes
npm run api:check                             # fails when the generated client is stale (CI)
npm run e2e                                   # Playwright smoke: needs docker compose + the API (dev profile, Mailpit SMTP)
```

## Architecture in one paragraph

Onion architecture, `infrastructure → application → domain`, enforced by plain JUnit 5 tests
(`OnionArchitectureTest` - no ArchUnit). `domain` is
pure Java and split by DDD building block: aggregate roots and their internal entities in
`domain.model.entity` (`Session` + `Booking`, `Association` + `Level`, `Subscription`, ... implement the
`AggregateRoot`/`Entity` markers from `domain.shared`), value objects (records/enums implementing
`ValueObject`, never depending on entities) in `domain.model.valueobject`, operation outcomes in
`domain.model.result`, domain services (`BookingEligibility`) in `domain.service`, and one stateless `*Factory` per aggregate root in `domain.factory`
(the only place an aggregate is created or reconstituted: services call `create...`, persistence mappers call `reconstitute...`;
constructors validate every invariant and are public only for the factories - an architecture rule keeps `new X(` and static
creators out of everywhere else). Request flow: Controller -> `*UseCase` -> `*Service` -> Repository -> Adapter -> Factory. Immutable
aggregates own their state machines and business rules; ports live in
`domain.repository`/`domain.port`. `application` has
one `UseCase<IN, OUT>` class per operation. `infrastructure` holds web (`controller`/`dto`/`mapper`/`exception`), persistence
(`entity`/`mapper`/`adapter`), security and notification adapters; the architecture test pins which
class kind lives in which package (§4 of architecture.md). Three models per concept (domain / JPA entity / web DTO), translated only
in mappers. Non-negotiables specific to this project: every business table and every repository
read is scoped by `association_id` (§8), times are UTC in storage and `Europe/Lisbon` for
schedules (§9, always via an injected `Clock`), and the last seat is protected by optimistic
locking + DB constraints (§10).

Spring Boot 4.1 gotchas (modular test autoconfig, Jackson 3 under `tools.jackson`, `@MockitoBean`
instead of `@MockBean`, Testcontainers 2.x module names) are the same as in task-manager-api -
see its CLAUDE.md.

## Tests

Domain/application: plain JUnit 5 + Mockito, no Spring. Persistence: `@DataJpaTest` +
Testcontainers, including a tenant-isolation case. Web: `@WebMvcTest`. Every test uses
`// Arrange` / `// Act` / `// Assert`; exceptions via `assertThrows`, values via AssertJ.
Write the failing test first. Architecture rules are plain JUnit 5 too (`OnionArchitectureTest` over
`JavaSourceFile`) - do not add ArchUnit or any other architecture-testing library.

## GitHub workflow

Repo: `mariohenriquep/regi-volley`. Every commit references an issue:
`<type>(<scope>): <subject>, closes|fixes|refs #<N>`. Work on a feature branch, not `main`.
No PR is merged by Claude - that's always a human decision.

These conventions are encoded in `.claude/`:

- Skills: `github-issues` (issues + linked sub-issues, traced to `US-xx`/`RN-xx`),
  `github-commit`, `github-pr`, `architecture-review`.
- Agents: `task-developer` (implements features, TDD), `unit-tester` (deepens tests, coverage,
  isolation/DST/concurrency tests), `architecture-reviewer` (read-only review),
  `devsecops-agent` (CI, security gates, threat modelling, RGPD), `pr-manager`,
  `issue-triager`.
