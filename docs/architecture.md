# Architecture

This is the source of truth for how regi-volley is structured. It inherits the conventions of
task-manager-api (same layering, same three-model split, same testing style) and adds the
concerns a multi-tenant booking system brings: tenant isolation, time zones and concurrent
booking. Keep it accurate; don't let it drift from what the code actually does. Product scope
and business rules (`US-xx`, `RN-xx`) live in [`requirements.md`](requirements.md).

## 1. Layers and dependency direction

Three concentric layers, dependencies only ever point **inward**:

```
infrastructure  →  application  →  domain
```

- **`domain`** (`com.regivolley.api.domain`) — aggregates, entities, value objects, domain
  services, factories, domain exceptions and port interfaces (repositories, notifier). Nothing outside this package may be imported here.
- **`application`** (`com.regivolley.api.application`) — one use case per operation, plus
  command records. Depends only on `domain`.
- **`infrastructure`** (`com.regivolley.api.infrastructure`) — everything that talks to the
  outside world: `web`, `persistence`, `security`, `notification`, `config`. Depends on both
  inner layers; nothing may depend on it.

**The request flow** (decided by the product owner, 8/10/2026; the factory step is issue #34):

```
Controller  ->  UseCase (interface)  ->  Service (application)  ->  Repository (port)  ->  Adapter  ->  Factory
```

A controller (`infrastructure.web.controller`) only translates HTTP to a command and a result back to a DTO, and calls a `*UseCase`
interface; it never names a `*Service`, a repository port, a factory, an entity or anything in `infrastructure.persistence`. The
`*Service` in `application.usecase` *manages the request*: transaction and retry, authorization, loading through ports, **creating new
aggregates through factories**, invoking domain behaviour, saving, notifications after the commit. Ports are implemented by adapters
in infrastructure, whose mappers **reconstitute** stored aggregates only through factories (`*Factory.reconstitute...`). The
**factories** (`domain.factory`) are therefore the only place an aggregate is created or reconstituted. `OnionArchitectureTest` pins
all of it: a `*Service` lives only in `application.usecase` or `domain.service`; a controller may depend only on `application.usecase`
`*UseCase` interfaces, `application.command`, `application.result`, `web.dto`, `web.mapper`, its own package, and `CurrentActor` /
`AuthenticatedActor` / `RequestIds` from `infrastructure.security`; and an aggregate root or entity is constructed (`new X(`) only
inside `domain.factory`, its own class, or - for an internal entity - its root (section 4, *Factory*).

Mechanically enforced by
`src/test/java/com/regivolley/api/architecture/OnionArchitectureTest.java` - plain JUnit 5, no
architecture library (NFR "Qualidade"). It scans `src/main/java` with `JavaSourceFile`, which
resolves each file's package and every package-qualified reference (imports, static and wildcard
imports, inline fully qualified names; comments and strings ignored). `JavaSourceFileTest` proves
the scanner itself detects violations, so a rule can't pass vacuously. A new rule is a new `@Test`
in `OnionArchitectureTest`. `JavaSourceFile` also reports the top-level type's name, kind
(class/record/enum/interface), modifiers and implemented interfaces, which the building-block
rules in §4 use.

## 2. Domain purity

`domain/` is plain Java with **zero framework dependencies** — no Spring, no JPA/Hibernate, no
Jackson, no Lombok. Aggregates hand-write constructors, accessors, `equals`/`hashCode`.
`@Service`/`@Component` on application-layer classes is accepted as a DI marker. Nothing from
`org.springframework..`, `jakarta.persistence..` or `jakarta.validation..` may appear in
`domain/`; nothing from `org.springframework.security..` may appear in `domain/` or
`application/`.

## 3. The three models, never mixed

Every concept has three distinct types: the domain aggregate (`Booking`), the persistence record
(`BookingJpaEntity`, `infrastructure.persistence.entity`) and the wire shape (`BookingResponse`
and request DTOs, `infrastructure.web.dto`). Translation happens only in explicit mappers
(`*PersistenceMapper`, `*WebMapper`). A controller never returns a JPA entity, and a JPA entity
never appears in `domain/`.

## 4. Package placement

| What | Package |
|---|---|
| Aggregate roots (`Session`, `Plan`, `Subscription`, `Payment`, `Association`, `Member`, `JoinRequest`, `TrainingGroup`, `Venue`) and the entities inside them (`Booking`, `Level`) | `domain.model.entity` |
| Factories (one `*Factory` per aggregate root: `SessionFactory`, `PlanFactory`, `SubscriptionFactory`, `PaymentFactory`, `AssociationFactory`, `MemberFactory`, `JoinRequestFactory`, `TrainingGroupFactory`, `VenueFactory`) | `domain.factory` |
| Value objects: ids, `Money`, `BookingPolicy`, `ContactDetails`, status/type/role enums, ... | `domain.model.valueobject` |
| Outcomes returned by aggregates that contain entities (`BookingResult`, `CapacityChange`, ...) | `domain.model.result` |
| Domain services and their inputs/outputs (`BookingEligibility`, `BookingTarget`, `PaymentLedger`, ...) | `domain.service` |
| `AggregateRoot` / `Entity` / `ValueObject` markers, shared validation (`FieldRules`) | `domain.shared` |
| Domain exceptions | `domain.exception` |
| Repository ports (interfaces only, one per aggregate root) | `domain.repository` |
| Other outbound ports (e.g. `Notifier`) | `domain.port` |
| Use case interface (`*UseCase`) + implementation (`*Service`) and their package-private helpers (`UnitOfWork`, `SeatPromoter`, ...) | `application.usecase` |
| Outbound ports the application owns that are not about the domain (`TransactionRunner`, the credential `*Store`s, `PasswordHasher`, `AccessTokenIssuer`, `PrincipalVerifier`, `AttemptThrottle`, `SecretGenerator`, `BackgroundWork`, `CommonPasswordList`, `AccountLinkMailer`, `AccountProvisioner`, `CredentialsEraser`); interfaces only, no Spring | `application.port` |
| Application-owned credential vocabulary: `UserAccount`, `Membership`, `RefreshToken`, `EmailLink`, `AccessToken`, `AccountLink`, their status enums and lifetimes (`RefreshTokenPolicy`, `EmailLinkPolicy`); plain Java, no Spring (an architecture rule) | `application.identity` |
| Exceptions the application raises for its own refusals (`InvalidCredentialsException`, `InvalidRefreshTokenException`, `InvalidLinkException`, `RateLimitExceededException`, `ServiceBusyException`, `AccountAlreadyExistsException`, `LinkAlreadyIssuedException`) | `application.exception` |
| Use case input records | `application.command` |
| Use case output records | `application.result` |
| REST controllers, one per resource (`PublicAssociationController`, `SessionController`, `LevelController`, `VenueController`, `TrainingGroupController`, `PlanController`, `JoinRequestController`, `MemberAdminController`, `MemberSelfController`, `SubscriptionController`, `PaymentController`, `CoachingController`, plus `AuthController` and `MeController`) | `infrastructure.web.controller` |
| Request/response DTOs, error shape (records: `*Request` in, `*Response` out, nested `*View` records inside a response; `MemberRoleName`, `PaymentStatusName`, `PlanTypeName`, `PaymentMethodName`, `AttendanceMarkName` are the wire spellings of the enums a client names, each mapped to the domain's by an exhaustive `switch`; `PlausibleDate` bounds a client's dates) | `infrastructure.web.dto` |
| `@RestControllerAdvice` exception mapping (`*ExceptionHandler`) | `infrastructure.web.exception` |
| Domain ↔ DTO translation (`*WebMapper`: request → command, result → response; the only place a path UUID becomes a typed id, so controllers name no domain type) and the CSV rendering of the payment list (`SubscriptionCsvWebMapper`) | `infrastructure.web.mapper` |
| Public read model of an association (`PublicAssociationPage` and its parts, an explicit whitelist) | `application.result` |
| JPA entities (`*JpaEntity`) | `infrastructure.persistence.entity` |
| Spring Data repository interfaces (`*JpaRepository`, package-private) and repository port implementations (adapters) | `infrastructure.persistence.adapter` |
| Entity ↔ domain translation (`*PersistenceMapper`) | `infrastructure.persistence.mapper` |
| Spring Security configuration, filters (`*Filter`), entry point / access-denied handler, JWT keys, decoder and issuer, `PrincipalResolver`, `AuthenticatedActor`, `SecurityAccountLookup` (the per-request account read that `persistence.adapter` implements), the JWT adapters (`JwtAccessTokenIssuer`), the password and secret adapters (`Argon2PasswordHasher`, `SecureSecretGenerator`, `BundledCommonPasswordList`), `RateLimiter` and its two filters (`RateLimitFilter` per IP, `UserRateLimitFilter` per authenticated user), the cookie guard, `ExecutorBackgroundWork` | `infrastructure.security` |
| Notification sending: `SmtpNotifier` (adapter for `Notifier`) and `SmtpAccountLinkMailer` (adapter for `AccountLinkMailer`; account links, section 11 *Emailed links*), their machinery (`MailDispatcher` asynchronous bounded sender with retries and `PermanentMailFailure` the "do not retry" mark, `MailDelivery` the MIME message over `JavaMailSender`, `MailTemplates` + `NoticeKind` + `MailContent` the text / HTML rendering, `MailLinks`, `MailFormats`) and the stand-ins `LoggingNotifier` / `LoggingAccountLinkMailer` (log ids and link references only), active when no SMTP host is configured (profiles `dev` / `test` only) | `infrastructure.notification` |
| `TransactionRunner` implementation (`REQUIRES_NEW` template) | `infrastructure.persistence.adapter` |
| Spring `@Configuration` beans that are not security (clock, schedulers, the start-up guard on the database secret and the mail settings, `MailConfiguration` choosing the SMTP or the logging adapters, `MailSettings` the SMTP environment) | `infrastructure.config` |
| The development data seed (issue #59): `DevDataInitializer` (`ApplicationRunner`), `DevDataSeeder` (drives the use cases), `DevAccountActivator` (sets the password and confirms the membership through the credential ports, in place of the emailed link) and the `@DevSeedOnly` marker (`@Profile("dev & !prod")` + `regi-volley.dev-seed.enabled`); see section 11, *Dev data seed* | `infrastructure.devseed` |
| The credential `*Store` adapters and `SecurityAccountLookupAdapter` (`*StoreAdapter`) | `infrastructure.persistence.adapter` |
| `app_user` / `membership` / `refresh_token` / `email_link` JPA entities (`UserAccountJpaEntity`, ...) and their `*PersistenceMapper`s | `infrastructure.persistence.entity` / `.mapper` |
| Credential endpoints (`AuthController`), its package-private `RefreshCookie` helper, the request/response records (`LoginRequest`, `AccessTokenResponse`, ...) and `AuthWebMapper` | `infrastructure.web.controller` / `.dto` / `.mapper` |
| Email templates (`mail/<notice>.txt` / `.html` inside `mail/layout.*`, `{{placeholder}}` substitution) | `src/main/resources/mail` |

A class that doesn't fit one of these rows is a signal to reconsider the design — flag it rather
than inventing a package ad hoc. If `domain.model.entity` grows unwieldy, splitting it per
aggregate (`domain.model.entity.booking`, ...) is a deliberate change to this table, not a
drive-by.

### DDD building blocks

The packages are the DDD building blocks, and `OnionArchitectureTest` enforces them (§1):

- **Aggregate root** (`implements AggregateRoot`) - owns a consistency boundary and its
  invariants and state machine; the only thing a repository loads or saves, and the only thing
  other aggregates may point to (by id). Lives in `domain.model.entity`.
- **Internal entity** (`implements Entity`) - has an identity but exists inside one aggregate
  (`Booking` in `Session`, `Level` in `Association`). It sits in the same package as its root, so
  its transition methods stay package-private and reachable only through the root. Its constructor is `public` (the factory of
  its root reconstitutes it from storage, and Java cannot grant a class in another package less than that); the root creates
  new ones, and `OnionArchitectureTest` lets nothing else call it (see *Factory*). No repository of its own.
- **Value object** (`implements ValueObject`) - immutable, defined by its values, validates
  itself. A record or an enum (a final immutable class only when an accessor must differ from
  the component, e.g. `ContactDetails.phone()` is an `Optional`). Never depends on entities,
  results or domain services. Lives in `domain.model.valueobject`.
- **Result** - the record an aggregate method returns when one operation changes the root and
  its inner entities together (`BookingResult`, `CapacityChange`, ...). `domain.model.result`.
- **Domain service** - domain logic that spans aggregates and fits none of them
  (`BookingEligibility`); it takes plain facts, no ports. Most are stateless; `PaymentLedger` is an immutable
  value-holding service, built from the facts of one subscription (its price and payments) and answering questions
  about them - accepted explicitly, as it still holds no ports and no mutable state. Types named `*Service`,
  `*Eligibility`, `*Calculator`, `*Evaluator` or `*Specification` live only in `domain.service`,
  and nothing there is an entity or value object.
- **Factory** - creates a **new** aggregate (id generation, defaults, the initial state, creation rules that span several
  aggregates) and **reconstitutes** a stored one (`create...` / `reconstitute...`); the only place either happens. One final,
  stateless `*Factory` class per aggregate root in `domain.factory`, with static methods (no state, no collaborators, no
  wiring: ids come from `XId.generate()` and time from the `Clock` the caller passes in). The reconstitution of an internal
  entity goes through its root's factory (`SessionFactory.reconstituteBooking`, `AssociationFactory.reconstituteLevel`). Creation
  rules that need other aggregates live here: `SubscriptionFactory` (no overlap with the member's active subscriptions, RN-16, and
  the snapshot of the plan's terms and price), `MemberFactory.fromApprovedJoinRequest` (the member a join request becomes, at the
  entry level, RN-20), `SessionFactory.createSessionsFor` (one session per occurrence a `TrainingGroup` reports as missing,
  `TrainingGroup.occurrencesToGenerate`), `PaymentFactory` (a payment and its reversal). A factory depends only on
  `domain.model.*`, `domain.shared`, `domain.exception` and other factories in `domain.factory`; a domain service may use one (`PaymentLedger` hands back the payment
  the factory builds), but the model never does.
  **Constructors validate and are public.** Every invariant of an aggregate is checked in its constructor, and every
  transition builds its result through the same constructor, so no path yields an invalid aggregate. Java has no "friend" for a
  class in another package, so the constructor is `public` for `domain.factory` to reach it; the price is that anything could
  call it, which is why `OnionArchitectureTest` closes every other way in (all on `src/main`, each with a non-vacuity check and a
  planted-violation test):
  - `new X(` / `X::new` for a type of `domain.model.entity` is allowed only in `XFactory`, in `X` itself and - for the internal entities
    `Booking` and `Level` - in their root (`Session.book` makes the `Booking`, `Association.addLevel` the `Level`: the root guards its
    parts). So a factory builds only its own root and that root's internal entities, never another aggregate.
  - A type in `domain.model.entity` declares **no non-private static method** except an explicit allowlist (today only
    `Subscription.holdingPlaceFor`, a finder over a collection that creates nothing). Package-private counts as non-private, so a
    `static X create(...)`, `of(...)`, `duplicate(...)` or any other static route to a new instance is refused whatever it is called.
  - `XId.generate()` appears in `domain.model.entity` only as `BookingId` in `Session` and `LevelId` in `Association`: a root numbers
    the parts it creates, and cannot mint a new instance of itself (a `Plan.duplicate()` would need `PlanId.generate()`).
  - Reflection and method handles (`java.lang.reflect`, `java.lang.invoke`, `getDeclaredConstructor`, `newInstance`, `setAccessible`,
    `Class.forName`, ...) are used only in `infrastructure`.
  - A factory is a stateless utility class: no instance field, no instance method, only a private constructor.
- **Repository** - one port per aggregate root in `domain.repository`; adapters in
  `infrastructure.persistence.adapter`.
- **Shared kernel** - `domain.shared` holds the three markers and the validation helper
  `FieldRules`; it depends on nothing in the project except `domain.exception`.

The same test also pins the factories: `*Factory` types in the domain only in `domain.factory` and only final classes there, one for
every aggregate root, depending only on the model, the shared kernel, the domain exceptions and other factories (never on ports or
domain services), never used by the model, and the construction, static-method, id, reflection and statelessness rules above. The "persistence mappers reconstitute through
factories" and "services create only through factories" rules each carry a non-vacuity check and a planted-violation test.

The same test also pins the infrastructure naming: `*Request`/`*Response`/`*Dto` only in
`infrastructure.web.dto` (and no record there other than a `*Response`, nested ones included, has a component named `associationId`,
`tenantId`, `roles` or `version`: the tenant comes from the token), `*Controller` only in `infrastructure.web.controller`, `*ExceptionHandler`
only in `infrastructure.web.exception`, servlet filters (anything touching `jakarta.servlet.Filter` or
`org.springframework.web.filter`) and `*PrincipalResolver` only in `infrastructure.security`; `com.nimbusds` only in
`infrastructure.security`, and `org.springframework.security` only there plus exactly `AccessDeniedException` and
`AuthenticationException` in the exception advice; `infrastructure.web` never touches persistence or
the repository ports; exactly one class, `AuthenticatedActor`, calls `new Actor(`; `*WebMapper` in `infrastructure.web.mapper`, `*PersistenceMapper` in
`infrastructure.persistence.mapper`, `*JpaEntity` in `infrastructure.persistence.entity`,
`*JpaRepository` in `infrastructure.persistence.adapter`; and every domain type must sit in one
of the domain packages above.

### Domain vocabulary (code is in English)

| Requirements (PT) | Code |
|---|---|
| Associação | `Association` |
| Pavilhão | `Venue` |
| Nível | `Level` |
| Turma | `TrainingGroup` (`Class`/`Group` clash with Java/SQL) |
| Sessão | `Session` |
| Membro | `Member` |
| Reserva | `Booking` |
| Lista de espera | `Booking` in status `WAITLISTED` |
| Plano | `Plan` |
| Subscrição | `Subscription` |
| Pagamento / Estorno | `Payment` / reversal (a `Payment` with `reversalOf` set; never `Refund`) |
| Falta | `NO_SHOW` |
| Evento | `Event` |
| Pedido de adesão | `JoinRequest` |
| Nome curto (URL) | `ShortName` |
| Consentimento RGPD | `GdprConsent` |

## 5. Patterns in use

- **Repository (port/adapter)** — ports in `domain.repository`, adapters in
  `infrastructure.persistence.adapter`. Application code never touches Spring Data or JPA.
- **Command pattern for use cases** — `UseCase<IN, OUT>`, one class per operation, reached through its interface from the controller
  (request flow, §1). Helpers that several services share (`SessionIssuer`, `EmailLinkIssuer`, `CredentialLinkConsumer`) are
  package-private in `application.usecase`.
- **Factory (static)** — `domain.factory`, one per aggregate root; services create through them, persistence mappers
  reconstitute through them (section 4, *Factory*).
- **Immutable aggregates with self-validating transitions** — state machines (RN-05 for
  `Session`, RN-12 for `Booking`, RN-18 for `Subscription`) live in the aggregate as an
  allowed-transitions map, exactly like `Task` in task-manager-api. A service never decides from
  outside whether a transition is legal.
- **Domain decides, application orchestrates** — "can this member book?" (RN-06/07/11/18/21) is
  answered by domain objects given the facts; the use case only loads those facts through ports
  and persists the outcome.
- **Explicit mappers** — plain static methods, no MapStruct/ModelMapper.

## 6. SOLID / GRASP, applied

- **SRP** — one use case per operation; controllers only translate HTTP ↔ use case.
- **OCP** — a new plan type (RN-13) or transition is a new case/entry, not a rewrite.
- **DIP** — application depends on ports it owns in `domain`; Spring wires the adapters.
- **Information Expert** — the aggregate that owns the data enforces the rule (capacity lives in
  `Session`, balance in `Subscription`).

## 7. Testing conventions

Identical to task-manager-api:

- **Domain** — plain JUnit 5, no Spring context.
- **Application** — JUnit 5 + Mockito, ports mocked, no Spring context.
- **Persistence** — `@DataJpaTest` + Testcontainers (real PostgreSQL), extending
  `AbstractPostgresIntegrationTest`.
- **Web** — `@WebMvcTest` + MockMvc, use cases mocked (the `*UseCase` interfaces, never the services): one test class per controller for the happy path, the validation 400s and the captured command, and `EndpointErrorMappingWebTest` over every authenticated route for 401/403/404/409/422/500. Security and error-mapping tests use the **real filter chain**,
  advice and controllers (`AbstractSecuredWebTest`: `@WebMvcTest` importing `SecurityConfiguration`, a mocked
  `MemberRepository` and the in-memory `SecurityAccountLookup`); test-only controllers live outside `com.regivolley.api`
  and are `@Import`ed so they never enter the route inventory.
- **API integration** (`src/test/java/.../integration`) — `@SpringBootTest` + Testcontainers over the whole HTTP stack, every set-up step done through the public API
  (`AbstractApiIntegrationTest`): the cross-tenant IDOR matrix, the registration-to-booking journey, the public endpoints'
  uniformity and rate limits, the CSV export, log hygiene over a journey, the last seat over HTTP, and the OpenAPI contract (§14).
- **Mail** — `SmtpNotifier` / `SmtpAccountLinkMailer` are tested over a real SMTP conversation with an in-process GreenMail server
  (`SmtpTestServer`, test scope; never a real provider) and mocked repositories: recipient, subject, text and HTML body, link, hostile
  names, tenant scoping, retries, and a `LogCapture` proving that no token, address, name or body reaches a log. The start-up guard and
  the SMTP / logging wiring are `ApplicationContextRunner` tests.
- **Architecture** — plain JUnit 5 (`OnionArchitectureTest`, see §1).
- **Assertions** — JUnit `assertThrows` for code that must throw, AssertJ `assertThat` for
  everything else; no `assertThatThrownBy`. When a use case throws, verify nothing was saved.
- **Arrange-Act-Assert** — every test has `// Arrange`, `// Act`, `// Assert` blocks; for
  throwing code, Arrange declares `Executable act = () -> ...` and Act is
  `assertThrows(Type.class, act)`. Exempt: the empty `contextLoads` smoke test.
- **Coverage** — JaCoCo ≥ 85% line and branch, enforced by `mvn verify`.

Additionally required here (see §8–§10): a **tenant-isolation test** for every repository adapter
and a **concurrent-booking test** for the booking path.

TDD flow: failing test first, at the layer the logic belongs to, then the minimum to pass.

## 8. Multi-tenancy

One shared database. **Every business table has a non-null `association_id`** and every
repository port method that reads business data takes an `AssociationId` — there is no
"find by id" without the tenant. The tenant comes from the authenticated principal in
`infrastructure.security`, never from a request body or path supplied by the client for
anything but public pages (US-24/26, resolved by the association's unique short name).

Each persistence adapter test includes an isolation case: data from association A is never
returned when querying as association B.

**The public list of events (US-26)** is the one business read that spans associations by design: `EventRepository.findListedBetween`
returns events of every association (or of one, chosen by its public short name), filtered by time and district. It returns only
what an event publishes (title, time, place, district, description, sign-up link or email, status), never a person, and
`ListPublicEventsService` adds only the organiser's name and short name. Every other event read and every write is scoped by
`association_id` like the rest, and `EventRepositoryAdapterTest` carries the isolation case.

**The language of a person's emails (issue #117)** is a contact preference kept beside the aggregates, not in them:
`member_language(member_id, association_id, language)`, tied to its tenant by the composite foreign key to `members(association_id,
id)`, and `join_request_language(join_request_id, association_id, language)`. `LanguagePreferenceStore` (`application.port`) reads
them only with the association, and `LanguagePreferenceStoreAdapterTest` carries the isolation case. The web layer turns the request's
`Accept-Language` into a `Language` (`LanguageWebMapper`) on the commands that can lead to a mail: `GET /me` (asked each time the app
opens or changes language) stores the member's, a join request and an association's founder keep the language of the page they were
sent from, a member added by an administrator starts with the administrator's, and an approved request passes its language to the new
member. Every mail (`SmtpNotifier`, `AccountLinkMailer`) then goes in the recipient's language, English when none is known; a
password-reset link goes in the language of the page that asked for it.

**The one exception: the credential tables.** `app_user` is a *person's* identity, not tenant business data, and one person
may later belong to several associations, so it has no `association_id`. Neither have the tables that hang off the account
(`refresh_token`, `email_link`); every association-bound fact lives in `membership(user_id, association_id, member_id, ...)`,
whose composite foreign key to `members(association_id, id)` keeps the member inside its tenant, and both `(association_id,
member_id)` and `(user_id, association_id)` are unique. The only code that reads a membership from a member starts from an
`AssociationId` (`MembershipStore.findByMember`, `SecurityAccountLookup.find`), `PrincipalResolver` asserts the stored tenant
and member equal the token's, and `MembershipStoreAdapterTest` / `SecurityAccountLookupAdapterTest` carry the isolation cases. `MembershipStore.findById` and
`findByUser` are identity-scoped by design (they have no association to filter by) and are reachable only from a credential the
user holds: a refresh token's own membership, or the account being logged in. No endpoint takes a membership or user id from the
client.

## 9. Time

- Instants are stored in UTC (`timestamptz`, `hibernate.jdbc.time_zone: UTC`).
- Recurring schedules (`TrainingGroup`) are expressed in local time — day of week + `LocalTime`
  in `Europe/Lisbon` — and converted to instants when sessions are generated (RN-01), so a 20:00
  class stays at 20:00 across DST changes.
- Domain and application code never call `Instant.now()`; they receive a `Clock` (bean in
  `ClockConfig`). Every deadline rule (RN-03, RN-10, RN-11) is tested with a fixed clock,
  including a case on a DST-change week.

## 10. Concurrency

The last seat must never go to two people, and the last credit must never be spent twice (NFR
"Concorrência"). Every aggregate root has a `version` (domain field, `@Version` column) and every
repository adapter saves through one path (`WriteSupport.write`):

1. lock the root row (`SELECT ... FOR UPDATE`, no outer-join fetch) - writers queue on the root,
   so child rows are always locked after it and two saves can't deadlock;
2. compare the stored version with the aggregate's version - a stale copy is rejected;
3. apply the domain state, flush;
4. if only child rows changed (bookings, levels), force the version increment
   (`PESSIMISTIC_FORCE_INCREMENT`), so every save moves the version by exactly one.

Any lock or version failure is translated to the aggregate's typed
`*ModifiedConcurrentlyException` (an `AggregateModifiedConcurrentlyException`). Use cases retry
in a **new transaction** (re-read, then confirm, waitlist or reject) and keep working with the
aggregate returned by `save`. The loop lives in the package-private `UnitOfWork` (`application.usecase`):
each attempt runs through the `TransactionRunner` port (`application.port`, implemented with a
`REQUIRES_NEW` `TransactionTemplate`, so the application never imports Spring's transaction API), at
most 5 attempts, the last conflict is rethrown (web: 409). Notifications are queued by the attempt and
sent by `UnitOfWork` only after the commit; a failing `Notifier` is logged and swallowed. Booking also takes the
member's row lock first (`MemberRepository.findByIdForUpdate`, inside the attempt's transaction), so one member's
concurrent requests queue up and the RN-07 overlap check (decided by `Session.requireNoOverlapWith` over the
sessions the repository narrows down) sees what the others committed. Database constraints are the backstop: a partial unique index
`(session_id, member_id) WHERE status <> 'CANCELLED'` on bookings (RN-07: one live booking per
member per session; rebooking after a cancellation is allowed) and a unique
`(association_id, training_group_id, starts_at)` on sessions. Bookings live inside the `Session`
aggregate and are persisted only through `SessionRepository.save(Session)`; the waitlist is read in
`requested_at, id` order (deterministic FIFO). Race tests with committed transactions cover the
last seat (2 and 8 contenders), the last credit, cancel-and-promote against a capacity change,
erasure against a stale edit, and approve against reject.

## 11. Identity and authentication

The design and its reasoning are in [`security/threat-model-rest-api.md`](security/threat-model-rest-api.md) (decision ids
`D-n`); this section says what the code does. Issue #26 is delivered in three steps: 26a (the security foundation, #30),
26b (credentials and sessions: users, login, refresh, links, rate limits, #31), 26c (controllers for the use cases, #32, section 14).

- **Infrastructure** (`infrastructure.security`): the filter chain, token verification and issuing, and the mapping from a
  token to the caller. The domain never sees any of it.
- **Domain**: a person's role *within an association* (`MEMBER`, `COACH`, `ADMIN`) is tenant
  business data recorded on `Member` - a person can hold several, the founder becomes admin
  (US-01). The domain records roles but never authorises with them. Roles are **not** in the token and the web layer has
  no role matrix: use cases check them with `Permissions` from the actor's `Member` (D-5). `GET /me` reports them to the client (`GetMyRolesService`, read from the `Member` on every call) so a screen can decide what to offer; it is display only.
- Rules about the actor's relationship to the data ("coach of this group", "owner of this
  booking") are decided by the domain or use case from the actor's `MemberId`.

**Filter chain** (`SecurityConfiguration`). Stateless, no sessions or cookies, CSRF off (no ambient credential: the token
is in the `Authorization` header; the two cookie endpoints of 26b get Origin and content-type checks, D-7a), form login /
basic / logout off, no actuator. Default deny: `anyRequest().authenticated()`, and `PublicRoutes` is the only way out of it
(`POST /api/v1/public/associations`, `GET .../{shortName}`, `POST .../{shortName}/join-requests`, the six
`/api/v1/auth/*` credential routes of 26b, and `/error`). `RouteInventoryTest` lists every mapped route as `PUBLIC` or
`AUTHENTICATED`; a controller that adds a route without a row fails the build, as does a row that contradicts the chain.
Order: `RequestIdFilter` (server-generated `X-Request-Id`, MDC `requestId` and a request attribute that survives into the
container's error dispatch; the client's value is ignored; the log pattern prints it) then the Spring Security filters, with
`RequestSizeLimitFilter` right after the header writer (413 over 64 KiB or after 64 KiB actually read, 411 for a chunked body;
Tomcat's swallow size is set explicitly) and `SuppressedEndpointsFilter` before CORS, which answers 404 to `/.well-known/**`:
Spring Security 7 would otherwise serve `/.well-known/oauth-protected-resource` to anyone, ahead of authorization and outside
the route inventory. Headers: `Cache-Control: no-store`, `nosniff`, `Referrer-Policy: no-referrer`, `Content-Security-Policy: default-src
'none'; frame-ancestors 'none'`, `X-Frame-Options: DENY`, HSTS one year with subdomains (Spring emits it on HTTPS requests
only, so it needs TLS or forwarded headers in front of the app). They are applied to every response, not only `/api/**`.
CORS is off; only under profile `dev` with `regi-volley.security.cors.allowed-origin` set is that single origin allowed
(explicit methods and headers, credentials only on `/api/v1/auth/**`; `*` is refused at start-up).

**Access token** (D-1, D-4). ES256, 10 minutes, skew 30 s, claims `iss=regi-volley-api`, `aud=regi-volley-web`, `sub` (user
id), `aid`, `mid`, `sv` (security stamp), `iat`, `exp`: ids only. `AccessTokenDecoderFactory` builds Spring's
`NimbusJwtDecoder` over a Nimbus processor whose `Es256KeySelector` returns a key only for `alg: ES256` with a `kid` of the
closed set (so `none`, HS\*, RS\*, a missing or unknown kid get no key before any cryptography); issuer, audience, expiry and
not-before are validated with the injected `Clock`, and a token missing any required claim is rejected. `AccessTokenIssuer`
(a `NimbusJwtEncoder` over the signing `ECKey`) is what 26b's login and refresh call. Only the `Authorization: Bearer`
header is read: a token in a query string or form body is not a credential, and on a public route no token is read at all (a
stale header cannot turn the login into a 401). A token must also have been issued no later than now plus the skew and live
no longer than the TTL plus the skew, whatever its signature says.

**Keys** (D-2, `JwtKeyLoader`, `JwtKeyConfiguration`). `JWT_SIGNING_KEY` (one private key) and `JWT_VERIFICATION_KEYS`
(public keys, always including the active one's) are read from the environment as JWK / JWK Set JSON or as PEM (PKCS#8
`PRIVATE KEY`, X.509 `PUBLIC KEY`) with a `kid: <id>` line before each block, because PEM cannot carry a key id. A PEM
private key has no public half the JDK can read, so it is paired with the verification key of the same kid; a JWK private
key brings its own. Every configuration is checked, under every profile: EC on P-256 only, `kid` present, no duplicate kid or
key, no private key in the verification set, the signing key's public half in the set, and a sign-then-verify probe proving
the pair matches; any failure stops the start. Rotation is by overlap (two public keys during the access lifetime). The
ephemeral key pair exists only under profiles `dev` and `test` and never when `prod` is active too (`prod,dev` still
needs a key); every other profile, including none, refuses to start without one. `StartupGuardConfiguration`
(`infrastructure.config`, active under `prod` and under any profile that is neither `dev` nor `test`) refuses a blank or the default `DB_PASSWORD` and an incomplete or unencrypted mail configuration (section 11, *Emailed links*). There is no
JWKS endpoint (no second verifier yet). Key material is never logged or printed (`toString` shows kids only).

**Principal** (D-5, D-6). `PrincipalResolver` runs after the signature check on **every** request and is the only code that
turns a token into an identity: the account must exist and be `ACTIVE`, its security stamp must equal `sv`
(constant-time), the membership must be `CONFIRMED` (all three from `SecurityAccountLookup`), and `MemberRepository.findById`
must return that member for that association, active and not anonymised. Any failure is a `PrincipalRejectedException`
(logged by ids and reason) and the client sees the constant 401. No cache, so deactivation, erasure and password change take
effect on the next request. The result is `AuthenticatedActor(userId, associationId, memberId)`; controllers take it with
`@CurrentActor AuthenticatedActor caller` (our name for `@AuthenticationPrincipal`) and call `caller.actor()`, the one
`new Actor(...)` in the codebase.

**The account lookup** (D-6). `SecurityAccountLookup.find(userId, associationId, memberId)` returns
`SecurityAccount(userStatus, securityStamp, membershipStatus, associationId, memberId)` or empty when the user has no
membership at exactly that member. `SecurityAccountLookupAdapter` (`persistence.adapter`) implements it with two indexed reads
(membership by user + association + member, then the account by primary key) and **no cache**, so a password change, a
deactivation or an erasure takes effect on the next request. `PrincipalResolver` additionally asserts the returned association
and member equal the token's (`MEMBERSHIP_MISMATCH`), so a lookup that answered with another tenant's row is never trusted;
`PrincipalResolver` also implements the application port `PrincipalVerifier` (the same checks without a token, answering a reason
code), which login and refresh ask. There is no deny-all fallback any more: without a lookup bean the application does not start. Tests use
`InMemorySecurityAccountLookup` (marked `@Primary` where a full context also has the real adapter).

**Where the credential flows live.** Login, refresh, logout, logout-all, activation, reset and reset-request are ordinary use cases
(request flow, §1): `AuthController` calls `LoginUseCase`, `RefreshSessionUseCase`, `LogoutUseCase`, `LogoutAllUseCase`,
`ActivateAccountUseCase`, `ResetPasswordUseCase` and `RequestPasswordResetUseCase`, implemented by the `*Service`s in
`application.usecase`, with commands in `application.command` and `SessionTokens` as the result. The services know no security
framework: they use the credential models in `application.identity` and the ports in `application.port` (`UserAccountStore`,
`MembershipStore`, `RefreshTokenStore`, `EmailLinkStore`, `PasswordHasher`, `AccessTokenIssuer`, `PrincipalVerifier`,
`AttemptThrottle`, `SecretGenerator`, `BackgroundWork`, `CommonPasswordList`, `AccountLinkMailer`, `TransactionRunner`),
which `persistence.adapter`, `infrastructure.security` and `infrastructure.notification` implement. `infrastructure.security` keeps
what is security machinery: the filters, `RateLimiter`, `PrincipalResolver` (also the `PrincipalVerifier`), the JWT code, the hasher
and secret adapters, `SecurityAccountLookup`. Transactions go through `TransactionRunner`.

**Credentials** (D-8, `PasswordHasher` port, `Argon2PasswordHasher`, `PasswordPolicy`). `DelegatingPasswordEncoder` with Argon2id as
default id (`{argon2id}`, 19 MiB, t=2, p=1, 16-byte salt, 32-byte hash) via BouncyCastle, `{bcrypt}` (cost 12) accepted as legacy and
replaced at the next successful login (`needsUpgrade`, a compare-and-set so a concurrent reset is never overwritten). At most 4 hashes
run at once; a caller waits for a slot at most 2 seconds, then gets `ServiceBusyException` (503 `SERVICE_BUSY` with `Retry-After`),
and the per-email and per-IP throttles are taken before any hashing. Passwords are NFKC-normalised before hashing. Policy (a
package-private class of `application.usecase` over the `CommonPasswordList` port): 10 to 128 characters, no composition rules, not on
the bundled offline list (`security/common-passwords.txt`, a seed list to be replaced by a vetted ~10k list before go-live), not the
email, its local part or the association's name; a refusal is `InvalidFieldException("password")` (422) and never quotes the value.
`app_user.password_hash` is null until activation; the security stamp is 256 random bits from `SecretGenerator`, never derived from
the password.

**Sessions** (D-7, D-7a, `SessionIssuer`). A refresh token is 256 random bits, stored as a SHA-256 hash in `refresh_token` (family,
parent, issued / absolute-expiry / idle-expiry / used / revoked), valid 30 days idle and 90 days from the login. Every `POST
/api/v1/auth/refresh` rotates it in the same family; presenting an already-rotated token revokes the family (and logs a security event)
unless it was rotated less than 10 seconds ago (a second tab: refused, nothing revoked); two requests racing to rotate the same token
are decided by a conditional update (`markUsed`), the loser being treated like the grace case. Each refresh re-asks the
`PrincipalVerifier`, so a deactivated member cannot refresh and loses the family. `logout` revokes the presented token's family,
`logout-all` revokes every family and rotates the stamp, so access tokens die at once; the link consumption below does the same, and
so does `password-change` (the other authenticated credential route, issue #91), which first checks the current password under the
login throttle, then answers with a fresh session for the caller so only the *other* devices are signed out. Revocations commit although the call then answers 401: the rotation returns an outcome inside
the transaction and the use case throws after it. The cookie is `__Secure-rt`, `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`,
no `Domain`, `Max-Age` as long as the token lives (`RefreshCookie`, a package-private helper beside `AuthController`); the body of
login and refresh carries only the access token (`{accessToken, tokenType: "Bearer", expiresIn: 600}`). `CookieEndpointGuardFilter`
guards `POST /auth/refresh` and `/auth/logout` (paths matched decoded, like Spring MVC does): the body must be `application/json`
(415), a request the browser marks `Sec-Fetch-Site: cross-site` is 403, and an `Origin`, if present, must be the API's own origin or
`regi-volley.security.web-origin` (`WEB_ORIGIN`, needed when TLS ends at a proxy), else 403.

**Login** (D-10, `LoginService`). One `InvalidCredentialsException` (401 `{"code":"INVALID_CREDENTIALS"}`) for unknown or malformed
email, account never activated, wrong password, disabled account, membership not confirmed, inactive or anonymised member and (MVP)
more than one confirmed membership; exactly one hash is verified in every case (a precomputed dummy hash when there is none to
check), and the reason goes to the audit log by id with the client address truncated (IPv4 /24, IPv6 /48; `ClientAddresses`).
Password-reset requests always answer 202 `{"status":"RECEIVED"}`; the work (lookup, link, mail) runs through `BackgroundWork` (small bounded executors, one per lane: `ACCOUNT_MAIL` for this and `ADMIN_RESEND` for an administrator's
resends, so a flood of resends can never take the reset mail's capacity; a full lane drops and logs) so response time says nothing; the mail itself is then a second asynchronous hop, queued on the SMTP adapter's own
dispatcher (so a reset can be dropped at either queue when it is full, and the user asks again). Join and registration need no email lookup (D-14 and the founder-only-unique
email), so there is nothing to enumerate: `PublicAssociationController` answers `202 {"status":"RECEIVED"}` to a join request whatever happened to it and registration echoes only the short name the visitor typed (§14).

**Emailed links** (D-11, `EmailLinkIssuer`, `CredentialLinkConsumer`). `email_link` holds the SHA-256 of a 256-bit token, a purpose
(`ACTIVATION` 7 days, `PASSWORD_RESET` 30 minutes), an optional membership and `consumed_at`; a newer link of the same membership
(activation) or user (reset) supersedes the older ones in the same transaction, and a user's spent links are cleared when a new one
is issued. Partial unique indexes allow one live activation link per membership and one live reset per user, so two links issued at
the same instant cannot both stay open: the loser gets `LinkAlreadyIssuedException` and its transaction is repeated (`Conflicts`).
Composite foreign keys `(membership_id, user_id)` on `refresh_token` and `email_link` keep a token or link from naming one user with
another user's membership. `POST /auth/activate {token, password}` and `POST /auth/password-resets {token, password}` check the
policy *before* spending the link, consume it with a conditional update (of two parallel uses one wins), set the hashed password,
rotate the stamp and revoke every refresh token; activation also confirms the membership, a reset never does (L4). Every unusable
link is the same 400 `INVALID_LINK`. A reset requested for an account that was never activated re-sends its activation link instead.
**Delivery:** `AccountLinkMailer.send(accountEmail, purpose, link)` mails the link to the *account's* address (`UserAccount.email()`),
never to a member's contact address, which an administrator can edit. The clear token exists only in the `AccountLink`
(`application.identity`) handed to the mailer, in the queued mail task and in the mail itself; every log line names the link by its
reference (`LoggingAccountLinkMailer` and the SMTP path alike), never its token, the address or the body.

**Email (issue #40, threat model G3).** `SmtpAccountLinkMailer` and `SmtpNotifier` (`infrastructure.notification`) implement the two
ports over Spring's `JavaMailSender`; `MailConfiguration` (`infrastructure.config`) wires them when `SMTP_HOST` is set and the logging
stand-ins otherwise. Settings come from the environment (`MailSettings`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURITY` = `STARTTLS` (default,
*required* not opportunistic, server certificate name checked) / `TLS` / `NONE`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `MAIL_FROM`, and
`WEB_ORIGIN` for the links). Outside `dev` and `test` the start-up guard (`StartupGuardConfiguration`) refuses to start unless host, port,
credentials, a valid `MAIL_FROM`, an encrypted `SMTP_SECURITY` and an https `WEB_ORIGIN` are all set, naming the variables and never
their values; under `dev` / `test` without a host the logging adapters stay. Whatever the profile, `MailSettings.structuralProblems()`
(the one validation, used by the guard and by the sender bean) refuses a port outside 1-65535, an unknown `SMTP_SECURITY`, a malformed
`MAIL_FROM`, and `SMTP_SECURITY=NONE` towards any host except `localhost`, a loopback address or `mailpit`; a port that does not fit the mode
(TLS on 587, STARTTLS on 465) is logged as a warning. The send is **asynchronous and bounded**: the use cases
still call the `Notifier` after their commit on the request thread, and the adapter only queues a task on a `MailDispatcher` (2 daemon
threads each; account links have a queue of their own of 100 tasks, notices one of 500, so a burst of one kind cannot push out the other;
over the bound the task is dropped and logged); the task reads the recipient through the tenant-scoped repositories (`MemberRepository`,
`JoinRequestRepository`, `SessionRepository`, `AssociationRepository`: every call names the association, so another tenant's id resolves
to nothing and nobody is mailed), renders and sends. A failing task is retried after 5 s, 30 s and 2 min (a waiting retry holds no thread)
and then given up, except that a `PermanentMailFailure` (an address that does not parse, a template that cannot be filled, an SMTP 5xx
refusal) is attempted once; the log has the task's description (ids), the attempt number and the exception *class*, never a message or stack
trace, which can quote an address. A task that dies with an `Error` still frees its slot. The no-show warning resolves the member, the association and the active administrators (`findActiveAdminIds` +
`findByIds`) and renders every message *before* queuing the first one, then queues one task per mailbox: a lookup that fails retries the
whole notice with nothing sent, and a failing mailbox is retried alone, so nobody gets a second copy. The queue is in memory (a restart loses
what waited, like the rate limiter: the user asks again).

*What a message contains.* Fixed subjects (`NoticeKind`, one per language), never a value. Bodies are plain text plus simple HTML
from `mail/<notice>.txt|html` inside `mail/layout.*` (English) or `mail/pt/...` (European Portuguese), filled by `MailTemplates` in one pass of `{{placeholder}}` substitution (a value that
looks like a placeholder is not expanded; a placeholder without a value fails instead of sending half a mail). Every value is data:
control, format and line-separator characters become spaces (header injection, bidi spoofing), it is cut at 200 characters, text a mail
client would make clickable (`://`, `www.`, `@`) is broken with a zero-width space (a visitor-chosen association name such as `Win at
https://evil.example` cannot become a link in a mail from us; best effort, the choice is explained in the threat model section 14), and it
is HTML-escaped in the HTML part; a link must be http(s). The two join notices end with "If you did not ask to join, ignore this message"
because the address is whatever a stranger typed. Only the association's name, a Lisbon `dd/MM/yyyy HH:mm` date, a count and, for
a cancellation, the coach's reason are printed; greetings are generic, because a member's or an applicant's name was typed by a visitor and
the mail can reach an address that is not theirs. The one exception is the no-show warning to the administrators, who need to know who it
is. The administrator's rejection reason is not passed on by the port. The recipient is parsed as exactly one mailbox (`a,b@x` cannot add
a second), messages carry `Auto-Submitted: auto-generated`, and recipients who are deactivated, erased or anonymised are skipped, not
retried.

*Links* are `WEB_ORIGIN` + a frontend route, with the token in the **fragment** (D-11: not sent to a server, so in no access log or
`Referer`) and percent-encoded: `/activate#token=<token>` and `/reset-password#token=<token>`. The frontend serves both routes, reads the
fragment, removes it from the address bar (`history.replaceState`) and `POST`s the token with the new password to `/api/v1/auth/activate` or `/api/v1/auth/password-resets`. `MailSettings` is the one place that normalises the origin (no trailing slash); `MailLinks` refuses one that is not, and `NoticeKind` is the
one mapping from a link purpose to its notice and route. Under `dev` / `test`
an unset `WEB_ORIGIN` falls back to `http://localhost:5173`. Account links go to the account address, booking notices to the member's
contact address, the rejection to the request's address (all resolved by id). Development reads mail in Mailpit (`docker-compose.yml`,
README *Email*); tests use an in-process GreenMail server (test scope), never a real provider.

**Provisioning** (D-11, section 6, `AccountProvisionerService`). `RegisterAssociation` (the founder) and `ApproveJoinRequest` call
the application port `AccountProvisioner.provision(associationId, memberId, email)` after the commit (`AccountProvisioning`: a
failure is logged by ids and never undoes the use case, risk R3). The implementation, itself in `application.usecase`, creates the
account for the email (or reuses the existing one untouched), a PENDING membership and an ACTIVATION link mailed after its own
transaction; it is idempotent and repeats the transaction when it loses a race on the unique email or on the link. The administrator's recovery,
`ResendActivationLink` (section 14), issues a new ACTIVATION link for a PENDING membership through the same `EmailLinkIssuer` (mailed to the
account's address) and calls the provisioner for a member that has no membership yet. `CredentialsEraser`
(`CredentialsEraserService`) is used by the erasure use case (`EraseMember`, issue #92): it deletes the membership and, when it was the
user's only one, the account with its tokens and links.

**Dev data seed** (issue #59, `infrastructure.devseed`). Under profile `dev` and never `prod` (`@DevSeedOnly` = `@Profile("dev & !prod")` +
`@ConditionalOnProperty regi-volley.dev-seed.enabled=true`, which only `application-dev.yml` sets, from `DEV_SEED_ENABLED`, default true), the
`DevDataInitializer` runs once at start and, unless the association `volei-lisboa` exists, has `DevDataSeeder` create it through the use cases
(`RegisterAssociation`, `SubmitJoinRequest` + `ApproveJoinRequest` for the coach, `GrantRole`, `CreateVenue`, `CreateTrainingGroup`,
`CreatePlan`, `AssignPlan`, `RecordPayment`, `GenerateSessions`), so every rule applies; the use cases get their `Actor` from `AuthenticatedActor`, the
one place an actor is built. `DevAccountActivator` is the only shortcut: it sets the dev password, confirms the membership and closes the activation
link that provisioning issued, in one transaction through `UserAccountStore` / `MembershipStore` / `EmailLinkStore`, because a fresh database has no
mailbox to read. It is a bean of the same profile only, no endpoint reaches it and the activation flow of the previous paragraphs is unchanged. A
failed seed is logged by exception class and does not stop the start; the log has ids only. `OnionArchitectureTest` pins it: every type in `infrastructure.devseed` (the marker itself aside) carries `@DevSeedOnly`, and nothing outside the package references it (each rule with a planted-violation test).

**Rate limiting** (D-9, `RateLimiter`, `RateLimitFilter`). bucket4j token buckets in bounded, expiring Caffeine caches (one per rule;
100 000 keys for address rules, 20 000 for the email-keyed ones, which an attacker controls; in memory, so a restart resets them and a
second instance would need a shared store, risk R5), on the injected `Clock`. Per IP in `RateLimitFilter`, before the body is parsed
and before any hash: login 30 / 10 min, refresh 60 / min, activation and reset confirmation 30 / h (one bucket), password-reset
requests 10 / h, `POST /public/associations` 3 / h, join requests 5 / h, the public page 120 / min. The key is the address as
`RateLimiter.addressKey` makes it: IPv4 whole, IPv6 by its /64 (a subscriber owns a /64, so rotating inside it must not give a fresh
bucket), IPv4-mapped IPv6 as the IPv4. Per email hash through the `AttemptThrottle` port (`RateLimitingAttemptThrottle`):
login 5 / 15 min, reset 3 / h (unknown emails count the same); `RateLimiter.joinKey` serves the 3 / day per (association, email) join
limit, taken by `SubmitJoinRequestService` through `AttemptThrottle.checkJoinRequest` before anything is looked up and for every outcome; registration has
3 / day per founder email hash (`checkRegistration`, `RegisterAssociationService`, taken once the input is valid and before the short name is looked up), because each registration mails that
address an activation link and the per-IP limit alone lets many addresses flood one mailbox (#35, #40). An administrator's resend of an activation link is limited to 30 an hour per association (`ASSOCIATION_RESEND`) and 3 an hour per (association, member) (`ACTIVATION_RESEND`), both in `AttemptThrottle.checkActivationLinkResend`, taken after the caller is authorised and before the member is looked up (so another association's id and an unknown one spend the same budget as a real member); and to 6 mails an hour per recipient address across associations (`LINK_MAIL_PER_ADDRESS`, `AttemptThrottle.checkLinkMailAddress`, taken once the member is found, by the member's contact address, which is the account's address until contact details become editable). That last bucket is its own: shared with password-reset requests it would let a flood of resends lock the owner out of their resets. The answer is 429 with `Retry-After` and no hard lock-out. **Client address:**
`getRemoteAddr()` only. `server.forward-headers-strategy` is `none` (`FORWARD_HEADERS_STRATEGY`), so `X-Forwarded-For` is ignored;
behind a known proxy set `native` *and* `server.tomcat.remoteip.internal-proxies` to that proxy (Tomcat's default trusts every
private range). **Order of checks on a join request:** every refusal that depends on the input alone (the short name, the contact details, the RGPD consent, the policy version) comes *before* the throttle and before any lookup, because a refusal placed after the member / pending lookup would tell a stranger which addresses are known (P1). A text that cannot be a short name is a 404 like an unknown one. Registration validates the whole input before it looks at the short name.

**Per user (U7):** `UserRateLimitFilter` sits right after the bearer token was verified and resolved and allows 300 calls a minute per user id (`RateLimitRule.USER`) over every authenticated route; a request without a valid token never reaches it and spends no one's budget.

**Errors** (`ApiExceptionHandler`, `infrastructure.web.exception`). One body `{code, message, requestId[, fields][, reason]}`.
403 `NotAllowedException`; 404 every `*NotFoundException` (also another tenant's id: same body, no id echoed); 202
`{"status":"RECEIVED"}` for `JoinRequestNotPossibleException` (D-14); 409 `ShortNameAlreadyTaken`, `MemberEmailAlreadyUsed`,
`LastAdministrator`, `DuplicateBooking` and any `AggregateModifiedConcurrentlyException`; 401 `INVALID_CREDENTIALS` (login) and
`UNAUTHENTICATED` (refresh); 400 `INVALID_LINK`; 429 `TOO_MANY_REQUESTS` and 503 `SERVICE_BUSY`, both with `Retry-After`; 422 every other
`BusinessRuleException` with its own English message (`InvalidFieldException` also names its field; a refused booking or cancellation also carries a `reason`, section 12); whatever a client can type is checked by the aggregates with `InvalidFieldException` (a plan whose terms do not fit its type, a level order that is not a permutation), so an `Invalid*Exception` invariant reaching the advice is a stored-data or programming error and stays a generic 500; 400 malformed,
invalid or unknown-property input with field names only, never values; 404/405/406/415 for the other Spring MVC errors;
500 for everything else, logging the exception class and the place it was thrown, never its message. Spring Security's
`AccessDeniedException`/`AuthenticationException` thrown inside a handler keep their 403/401. Errors raised in the filter
chain (401, 403, 411, 413) are written by the security layer in the same shape, and `ErrorPageController` replaces Boot's
error page so container-level errors have it too. `server.error.include-*` is `never`, and `DefaultHandlerExceptionResolver`
is raised to ERROR so Spring's own warnings never quote rejected input. `LogHygieneTest` captures the log and proves a
rejected email, a password, a token and an `Authorization` header never reach it.

Personal data (name, email, phone) is never written to logs or `toString` (NFR "Operação"/RGPD).
Erasure on request anonymises every aggregate holding it (`Member`, `JoinRequest`) while keeping
ids and history.

## 12. Domain exceptions and messages

Rule violations a user can trigger (booking window closed, session full, duplicate booking, ...)
are domain exceptions extending a common `BusinessRuleException`, carrying structured data
(ids, instants) plus an English message that the web layer may show as-is; times in those messages
are formatted in `Europe/Lisbon` as `dd/MM/yyyy HH:mm`, never raw UTC. Invariant and programming errors (invalid
reconstitution data, null arguments) use English messages and are never shown to users - they map
to a generic error.

**Language of the messages (issue #115).** The messages stay English in the domain. The web layer answers them in European
Portuguese when the request's `Accept-Language` prefers Portuguese (`pt`, `pt-PT`, `pt-BR`; best match between `en` and `pt`,
English for anything else or no header): `ApiMessageWebMapper` (`infrastructure.web.mapper`) holds the table of the English messages,
exact or as patterns that carry the values they quote (a Lisbon date, a count, a field name, a status), and `ApiExceptionHandler`,
`ErrorPageController` and the filter chain's `ApiErrorWriter` pass every body through it. Only `message` changes; `code`, `reason`
and `fields` stay what clients branch on. A message the table does not know is answered in English, so a new rule never breaks a
response; `ApiMessageWebMapperTest` scans the main sources for every fixed message of a `BusinessRuleException` and every refused
action, and fails when one has no Portuguese text.

**Machine-readable reasons (issue #57).** `code` stays `BUSINESS_RULE_VIOLATION` (422) or `CONFLICT` (409) and is what existing clients
read; a refused booking or cancellation adds a stable `reason` to the same body, so a client branches on it instead of on the message
text (which may be reworded). It is derived from the domain exception, never from its message, by `RefusalReasonWebMapper`
(`infrastructure.web.mapper`) into the wire enum `RefusalReason` (`infrastructure.web.dto`, documented in the `ApiError` schema of the
OpenAPI description). Only the user-reachable booking refusals have one; every other `BusinessRuleException` answers as before, and an
invariant stays the generic 500.

| `reason` | Raised by | Status | Rule |
|---|---|---|---|
| `MEMBER_INACTIVE`, `LEVEL_NOT_ALLOWED`, `NO_VALID_SUBSCRIPTION`, `PLAN_LEVEL_NOT_ALLOWED`, `NO_BALANCE`, `PAYMENT_OVERDUE` | `BookingNotAllowedException` (its `BookingRejectionReason`, under its own name) | 422 | RN-06, RN-14, RN-18, RN-21 |
| `BOOKING_NOT_OPEN`, `BOOKING_CLOSED` | `BookingWindowClosedException` (`kind()`: not yet open / already closed) | 422 | RN-03 |
| `OVERLAP` | `BookingOverlapException` | 422 | RN-07 |
| `DUPLICATE_BOOKING` | `DuplicateBookingException` | 409 | RN-07 |
| `COACH_OF_SESSION` | `CoachCannotBookOwnSessionException` | 422 | RN-02 |
| `SESSION_NOT_SCHEDULED` | `SessionNotScheduledException` | 422 | RN-05 |
| `CANCELLATION_CLOSED` | `CancellationClosedException` (at or after the start) | 422 | RN-10 |

A new reason is a new `RefusalReason` value plus a branch in the mapper; `RefusalReasonWebMapperTest` fails for a value no refusal produces.

## 13. Administration rules that span aggregates

The admin use cases (issue #25) keep these cross-aggregate rules in the application layer, each next to the lock
that makes it safe under concurrency:

- **Last administrator.** An association must keep one active administrator. Every attempt that can remove one
  (deactivating a member, revoking ADMIN) starts with `AdminGuard.serialise`: `AssociationRepository.findByIdForUpdate`
  takes the **association row** lock *before any member is loaded*, which queues such attempts one after the other.
  `AdminGuard.requireAnotherActiveAdmin` then counts with a fresh scalar query (`MemberRepository.findActiveAdminIds`,
  ids rather than entities). Locking the administrators' own rows is not enough: under READ COMMITTED the role rows are
  judged against an old snapshot and Hibernate hands back entities already loaded, so two removals could each count the
  other's administrator as the one that stays (reproduced; the race tests in `AdminFlowIntegrationTest` cover revoke vs
  revoke, revoke vs deactivate and deactivate vs deactivate). **Erasure** (`EraseMember`, issue #92) needs no guard of its own:
  `Member.erase` refuses an active member (`MemberStillActiveException`, 422), so the deactivation, which goes through this guard,
  always comes first and an erased member was never the last active administrator.
- **Venues.** `Venue` is an aggregate root, but `training_groups.venue_id` has no foreign key (V4 is applied). Creating a
  group and deleting a venue both start with `VenueRepository.findByIdForUpdate`, so a venue is never deleted under a group
  being created; deleting is refused while an ACTIVE group runs there (`VenueInUseException`).
- **Group and plan configuration.** What an aggregate cannot check alone lives in the domain where it can: coach eligibility
  is `Member.canCoach()` / `requireCanCoach()` (also used by session generation) and level ownership is
  `Association.requireLevels`. Editing a group is refused first when it is archived.
- **Plan assignment** authorises the administrator, then locks the member's row (as booking does), so two assignments cannot
  both pass the RN-16 overlap check; a deactivated member is refused. The subscription snapshots the plan's terms **and
  price**, so editing a plan never changes what existing subscriptions owe.
- **Payments are append-only (RN-19).** `Payment` has no version, `PaymentRepository` offers only `findById`,
  `findBySubscription` and `add`, the JPA entity is `@Immutable` and database triggers refuse any `UPDATE`, `DELETE` or
  `TRUNCATE` and the insert of a reversal of a reversal. A reversal is a second `Payment` with `reversalOf` set (positive
  amount, counted negatively); a unique constraint allows one reversal per payment and a composite foreign key keeps it on the
  same subscription. A payment cannot be dated after today in Lisbon. `PaymentLedger` (domain service) decides amounts and
  status from the subscription's own price; `PaymentSettling` saves the subscription *first* (its row lock and version
  serialise concurrent payments or reversals of one subscription) and adds the payment second. The adapter turns only the
  constraints that mean "lost a race" (second reversal, cross-subscription reversal, existing id) into
  `PaymentModifiedConcurrentlyException`; any other violation is rethrown as a data-integrity error.
- **Payment status.** PENDING -> OVERDUE is an administrator's decision (`MarkSubscriptionOverdue`); OVERDUE blocks booking
  (RN-18). PAID goes back to PENDING only through a reversal.
- **Join requests.** A partial unique index allows one PENDING request per (association, email); the use case answers a
  duplicate (pending request or existing member) with one generic `JoinRequestNotPossibleException`.
- **Administrator reads** (issue #49: `ListMembers`, `GetMemberDetail`, `ListLevels`, `ListVenues`, `ListTrainingGroups`, `ListPlans`, `ListSubscriptionPayments`) each start with `Permissions.requireAdmin`, take the tenant from the actor, and resolve every name (levels from the association, venues in one query, coaches / changers / recorders in one `findByIds`, plans in one `findByIds`, payments in one `PaymentRepository.findBySubscriptions`) in a batch, never per row; an id that cannot be resolved leaves its name out instead of failing the read. Whether an account is activated is the `MembershipStore` port's (`findConfirmedMemberIds` for a list, `findByMember` for one), so the application imports no security class.
- **Lists** (`MyPlan`, `ListSubscriptionsByPaymentStatus`) load members and plans in one batch (`findByIds`) rather than
  one query per row; a row whose member cannot be loaded is logged by id and left out instead of failing the list.

## 14. REST API (issue #32, step 26c)

Every use case of Phase 1 is reachable over HTTP except `GenerateSessions` / `GenerateSessionsForAllAssociations`, which the scheduler runs
(a client-triggered generation would need an `Actor` and an admin check; threat model section 2). Controllers follow the request flow of
section 1: they take the caller with `@CurrentActor`, hand path ids and the request record to a `*WebMapper` that builds the command, call
a `*UseCase` and map the result back; they hold no rule, no role check and no tenant logic.

**Conventions.** Resource-oriented paths under `/api/v1`. The tenant is never in a path, query or body: it is the token's (D-12), a
request record has no `associationId`/`tenantId`/`roles`/`version` (an architecture rule) and an unknown JSON property is a 400. An id in a
path is the *target* of an operation and is resolved inside the caller's association, so another association's id answers exactly like one
that does not exist (404, same body, id not echoed); `CrossTenantIdorMatrixIntegrationTest` compares the two for every route. A state change
that is not a plain update is a noun under the resource (`/cancellation`, `/deactivation`, `/approval`, `/archival`, `/reversal`, `/overdue-marking`), a role is
a sub-resource (`PUT`/`DELETE .../roles/{role}`), money is in cents, times are ISO-8601 UTC instants, weekly schedules are Lisbon local
`HH:mm`. Statuses: 201 for a created resource, 202 for "received", 204 for a delete, 200 otherwise. The status is written once, with `@ResponseStatus`; a `ResponseEntity` appears only for a 200 that sets a header (login and refresh set the cookie, the CSV export sets its download headers), and the three handlers that need a header with another status (registration's `Location`, the cookie-clearing `logout` and `logout-all`) set it on the `HttpServletResponse`. `Location` is sent only where a `GET` exists for it - today only the new association's public page - so no link points at a missing route;
errors are the one `ApiError` body (section 11). Lists return a JSON array.

| Method and path | Auth | Use case |
|---|---|---|
| `GET /public/associations/{shortName}` | public | `GetPublicAssociation` (US-24): name, locality, contact email, levels, active groups with schedule and venue, venues; no ids, no person |
| `GET /public/events?from=&to=&district=&association=` | public | `ListPublicEvents` (US-26): events of every association that have not ended, starting by the end of Lisbon day `to`, from `from` (today and 90 days when absent, at most a year, 422 on `to` otherwise), in one `district` (a `District` code, 422 otherwise) and/or of one association (short name, 404 if unknown); at most 200, soonest first, cancelled ones included and marked. Each with `associationName` and `associationShortName`. Rate-limited like the public page |
| `GET /events`, `POST /events`, `PUT /events/{eventId}`, `POST /events/{eventId}/cancellation` | admin | `ListEvents`, `PublishEvent`, `EditEvent`, `CancelEvent` (US-25): `title`, Lisbon `date`, `startTime`, `endTime` (at or before the start means the next day; at most 24 h), `location`, `district`, optional `description`, and exactly one of `registrationLink` (an absolute `http(s)` address) and `registrationEmail` (422 on `registration` otherwise). An event must start in the future; once cancelled or over it cannot change (422). Cancelling again answers the cancelled event |
| `POST /public/associations` | public | `RegisterAssociation` (US-01): `201 {"shortName"}` only, whatever the founder's email already was |
| `POST /public/associations/{shortName}/join-requests` | public | `SubmitJoinRequest` (US-05): `202 {"status":"RECEIVED"}` for new / already a member / pending (D-14); an input refusal (consent, contact data, policy version) is the same 400 / 422 for all three; 429 over 3 a day per (association, email) |
| `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/activate`, `/auth/password-reset-requests`, `/auth/password-resets` | public | credentials (section 11) |
| `POST /auth/logout-all` | token | credentials (section 11) |
| `POST /auth/password-change` | token | `ChangePassword` (issue #91): `currentPassword` and `newPassword`; a wrong current password is a 422 on `currentPassword` (never a 401), a new one the policy refuses or equal to the current one a 422 on `newPassword`; the per-email login throttle counts every attempt (429). On success the hash and the stamp change, every refresh token is revoked and the answer is a new access token plus refresh cookie, like a login |
| `GET /me/data-export` | token | `ExportMyData` (issue #92, RGPD access and portability): the caller's own data as a JSON attachment (`regivolley-my-data.json`): profile, consent, status, roles, join date, current level and level history by name, every subscription (plan name, terms, price, payment status) with its payments and reversals, and every non-cancelled booking since joining with group and venue. A name that can no longer be found is "(no longer available)", never dropped. One audit line with counts, no content |
| `GET /me/profile`, `PUT /me/profile` | token | `GetMyProfile`, `UpdateMyProfile` (issue #91, RGPD rectification): `name`, `email`, `phone` of the caller's own member; the PUT takes `name` and `phone` only (an `email` in the body is a 400): the email is the sign-in identity and changes elsewhere. `Member.changeContact` validates both; retried on an optimistic-lock conflict |
| `GET /me` | token | `GetMyRoles` (issue #62): `memberId` and `associationId` from the token plus `roles`, the roles the caller's `Member` holds *now* (`MEMBER`, `COACH`, `ADMIN`, once each, always in that order; a deactivated member would be listed as `MEMBER` only, as `Permissions` gives them no power - in practice the principal check answers 401 first). Read from the member on every call, never from the token (section 11), so a revoked role is gone on the next request. Information for the screens (which sections to offer): every operation is authorised again by its own use case. The controller calls the use case; it reads no repository |
| `GET /me/plan`, `GET /me/history` | token | `MyPlan` (US-23), `MemberHistory` (US-18): each entry `sessionId`, `trainingGroupId`, `trainingGroupName`, `venueName` (both left out if not found), `startsAt`, `endsAt`, `bookingId`, `status` |
| `GET /sessions?weekOf=YYYY-MM-DD` | token | `ListBookableSessions` (US-13): per line `sessionId`, `trainingGroupId`, `groupName`, `venueName` (left out if the venue cannot be found), `startsAt`, `endsAt`, `bookingOpensAt`, `freeCancellationUntil` (the last instant cancelling a CONFIRMED booking is free, from the association's `BookingPolicy` via `Session.freeCancellationDeadline`; information only, the API decides on submit; a waitlisted booking is always free), `capacity`, `freeSeats`, `waitlistSize` and, only when the *caller* has a live booking there, `myBookingStatus`, `myBookingId` (to cancel with) and, while waitlisted, `waitlistPosition` (1-based, from `Session.waitlistPosition`, the FIFO queue). Nothing about anyone else's booking |
| `GET /coaching/sessions?weekOf=YYYY-MM-DD` | coach (own sessions), admin (all) | `ListCoachingSessions` (US-11, US-12, US-17; issue #48): the staff's week, any Lisbon day of the week as for `GET /sessions` (same `@PlausibleDate` bounds, this week when absent). An active member holding COACH sees the sessions whose coach is them, an active ADMIN every session of the association (`Permissions.isStaffOf`), anyone else - a plain member, a coach whose COACH role was revoked - gets 403 (a deactivated member never gets this far: the principal check answers 401, and the use case refuses an inactive one too). Every status is listed (SCHEDULED, COMPLETED, CANCELLED), in start order. Per line `sessionId`, `trainingGroupId`, `groupName` and `venueName` (each left out if not found), `coachId`, `startsAt`, `endsAt`, `status`, `capacity`, the counts `confirmedCount` (seat holders: CONFIRMED, ATTENDED, NO_SHOW), `waitlistCount`, `attendedCount`, `noShowCount`, `unmarkedCount` (seat holders not marked yet), all read from the `Session` aggregate, and the action flags `canMarkAttendance` (`Session.acceptsAttendance`: not cancelled, started, someone unmarked), `canCancel` (`Session.canBeCancelled`: SCHEDULED and no mark made yet - the domain does not stop a cancellation at the start) `canChangeCapacity` (`Session.acceptsCapacityChange`: SCHEDULED and not started) and `canReschedule` (`Session.acceptsReschedule`: the same rule), plus `extra` (added by hand, outside the weekly schedule) and `rescheduled` (moved from its slot). The flags are the "action flags" the screens use in place of hypermedia links: information only, the operations decide again on submit. No person is named |
| `POST /sessions/{sessionId}/bookings` | token | `BookSession` (US-14): `201`, `CONFIRMED` or `WAITLISTED` with the place |
| `POST /sessions/{sessionId}/bookings/{bookingId}/cancellation` | token | `CancelBooking` (US-15, US-16): late / credit refunded / how many moved up; the booking stays in the history as `CANCELLED`, so it is not a `DELETE` |
| `POST /sessions/{sessionId}/cancellation` | coach of the session, admin | `CancelSession` (US-12) |
| `PUT /sessions/{sessionId}/capacity` | coach of the session, admin | `ChangeSessionCapacity` (US-11) |
| `PUT /sessions/{sessionId}/schedule` | coach of the session, admin | `RescheduleSession`: `date`, `startTime` (Lisbon), `durationMinutes` (1-240). Only a SCHEDULED session that has not started, to a time in the future (422 on `date`); a time the group already uses, or one that overlaps another of its live sessions, is a 422. Bookings stay; everyone CONFIRMED or WAITLISTED is emailed (`Notifier.sessionRescheduled`). The session keeps `occurrence_starts_at`, the slot it stands for, so the daily generation does not make that slot again (V11, unique per group) |
| `PUT /sessions/{sessionId}/attendance` | coach of the session, admin | `MarkAttendance` (US-17) |
| `GET /sessions/{sessionId}/roster` | coach of the session, admin | `GetSessionRoster` (US-17): the session summary and its live bookings - `seats` (CONFIRMED, ATTENDED, NO_SHOW, in booking order) and `waitlist` (promotion order) - each with `bookingId`, `memberId`, `memberName` and `status`; cancelled bookings left out; no email, no phone (`SessionRoster` / `RosterEntry`); the read model attendance is marked from. It also carries `coaching`, the session's own line of `GET /coaching/sessions` (same `CoachingSessionResponse`: group and venue name, `confirmedCount`, `waitlistCount`, `attendedCount`, `noShowCount`, `unmarkedCount` and the flags `canMarkAttendance` / `canCancel` / `canChangeCapacity`), built by the same `CoachingLines` helper from the `Session` and the clock, so the roster and the week list can never disagree and a screen needs no second request (issue #62); `SessionRoster` holds that line and answers its `sessionId()`, `startsAt()`, ... from it, and the top-level fields stay as they were |
| `GET /sessions/{sessionId}` | token | `GetSessionDetails` (issue #124): a session as a member opens it - `groupName`, `venueName` (left out if not found), `startsAt`, `endsAt`, `status`, `cancellationReason`, `capacity`, `seatsTaken` (seat holders), `waitlistSize` (a count, no names), `coachName`, `attendees` (the seat holders in booking order, each only `name` - first name and the initial of the last, `ShortNames`: "Ana S." - and `you`; no id, no contact, no attendance mark), the caller's own `myBookingStatus` / `myBookingId`, `note` (`text`, `authorName`, `updatedAt`, left out when there is none) and `canEditNote` (`Permissions.isStaffOf`; information, the note routes decide again). Who may open it: an active member whose level the group accepts (RN-21, the members who would find it in their week), one who has or had a booking in it, and every coach or administrator; anyone else is 403, another association's session 404 |
| `PUT /sessions/{sessionId}/note`, `DELETE /sessions/{sessionId}/note` | coach of the session, admin | `WriteSessionNote` / `RemoveSessionNote` (issue #124): `text`, trimmed, required and at most 1000 characters (422 on field `note`); the note records who wrote it last and when. `SessionNote` is its own aggregate (table `session_notes`, V14, keyed by the session, cascading with it) so writing it never takes the session's optimistic lock and never races the last seat (section 10). Any session state; removing a note that is not there is a 204 too. An audit line by id only |
| `GET /members?status=&q=` | admin | `ListMembers` (US-07, US-08; issue #49): `{members, truncated}`. Per member `memberId`, `name`, `email`, `phone`, `levelId`, `levelName`, `roles` (`MEMBER`, `COACH`, `ADMIN`, in that order), `status` (`ACTIVE` / `INACTIVE`), `accountActivated` (the membership is CONFIRMED, read in one batch through the `MembershipStore` port; PENDING or none is `false`) and `joinedAt`. By name (case-insensitive, then id), at most 300 (`MemberRepository.MAX_LISTED`, the NFR size; the service asks for 301 to set `truncated`). `status` filters; `q` (trimmed, at most 100 characters else 422 on field `q`) keeps members whose name or email contains it, ignoring case, matching `%`, `_` and `\` literally. **Anonymised members are not listed** (nothing to show, nothing to change). A deactivated or non-admin caller is 403. Roles and level history load in batches (`@BatchSize`), not per member |
| `GET /members/{memberId}` | admin | `GetMemberDetail` (US-04, US-07, US-20): the list's fields plus `anonymised` (an erased member shows the placeholder name and **no** email or phone), `levelChanges` oldest first (`fromLevelId/Name`, `toLevelId/Name`, `changedBy`, `changedByName`, `changedAt`; names resolved from the association and one member batch) and `subscriptions` newest first, at most 100 (`subscriptionsTruncated`): `subscriptionId`, `planId`, `planName`, `type`, `startDate`, `endDate`, `paymentStatus`, `priceCents`, `paidCents`, `outstandingCents` (both from `PaymentLedger` over one payments batch), `creditsUsed` and, for a pack or single session only, `creditsLeft` (`Subscription.creditsLeft`). Another association's member is a 404 |
| `GET /levels` | admin | `ListLevels` (US-03): the answer every level operation gives, `{levels: [{id, name, rank}], entryLevelId}` |
| `GET /venues` | admin | `ListVenues` (US-02): by name, `{id, name, address, courts, inUseByActiveGroup}`; the flag comes from one read of the groups and only informs the screen, `DELETE` decides again |
| `GET /training-groups?includeArchived=` | admin | `ListTrainingGroups` (US-09): active groups by name, then the archived ones when `includeArchived=true`; `{id, name, acceptedLevels: [{id, name}] (lowest first), venue: {id, name}, schedule: [{dayOfWeek, startTime (Lisbon HH:mm), durationMinutes}], capacity, coach: {id, name}, status}`; a name that cannot be found is left out |
| `GET /plans` | admin | `ListPlans` (US-19): by name, `{id, name, type, sessionsPerWeek, credits, priceCents, validityDays, allowedLevels: [{id, name}]}` (terms that do not go with the type are absent; no allowed level means no restriction, RN-14) |
| `GET /subscriptions/{subscriptionId}/payments` | admin | `ListSubscriptionPayments` (US-21, RN-17, RN-19): `{subscriptionId, paymentStatus, priceCents, paidCents, outstandingCents, payments: [{id, amountCents, paidOn, method, recordedBy, recordedByName, recordedAt, reversalOf}]}`, oldest first; the totals are `PaymentLedger`'s (payments minus reversals against the price the subscription was sold at) |
| `GET /association`, `PUT /association` | admin | `GetAssociationSettings`, `UpdateAssociationSettings` (US-01, RN-01, RN-03, RN-10, RN-11): the caller's own association (no id in the path), `{id, name, shortName, nif, locality, contactEmail, bookingWindowDays, freeCancellationHours, noShowLimit, sessionGenerationWeeks}`; the PUT replaces everything but the short name (the public address) in one save, and `Association.changeRules` refuses a rule out of range (1-60 days, 0-168 hours, 1-31 no-shows, 1-12 weeks) with an `InvalidFieldException` naming it |
| `POST /levels`, `PUT /levels/{levelId}`, `PUT /levels/order`, `PUT /levels/entry-level` | admin | `AddLevel`, `RenameLevel`, `ReorderLevels`, `ChangeEntryLevel` (US-03): each answers with the levels |
| `POST /venues`, `PUT /venues/{venueId}`, `DELETE /venues/{venueId}` | admin | `CreateVenue`, `EditVenue`, `DeleteVenue` (US-02) |
| `POST /training-groups`, `PUT /training-groups/{groupId}`, `POST /training-groups/{groupId}/archival` | admin | `CreateTrainingGroup`, `EditTrainingGroup`, `ArchiveTrainingGroup` (US-09) |
| `POST /training-groups/{groupId}/sessions` | admin, the group's active coach | `AddExtraSession`: one session outside the weekly schedule (`date`, `startTime`, `durationMinutes`, optional `capacity`, the group's when absent), 201 with the session. An archived group, a past time or a time the group already uses is a 422. An extra session stands for no slot (`occurrence_starts_at` null) |
| `POST /plans`, `PUT /plans/{planId}` | admin | `CreatePlan`, `EditPlan` (US-19) |
| `GET /join-requests` | admin | `ListPendingJoinRequests` (US-06) |
| `POST /join-requests/{requestId}/approval`, `.../rejection` | admin | `ApproveJoinRequest`, `RejectJoinRequest` (US-06) |
| `PUT /members/{memberId}/level` | admin | `ChangeMemberLevel` (US-04) |
| `PUT /members/{memberId}/roles/{role}`, `DELETE .../roles/{role}` | admin | `GrantRole`, `RevokeRole` (US-07) |
| `POST /members/{memberId}/deactivation` | admin | `DeactivateMember` (US-08) |
| `POST /members/{memberId}/reactivation` | admin | `ReactivateMember` (issue #66): an INACTIVE member is ACTIVE again and can sign in and book; cancelled bookings stay cancelled. An active member is returned unchanged, an erased one is a 422. One audit line |
| `POST /members` | admin | `AddMember` (issue #41): `201` with the member, ACTIVE at the entry level or at `levelId` (recorded as a level move by the administrator), `MEMBER` plus `COACH` when `coach` is true. No RGPD consent yet: the administrator never consents for the person. After the commit an activation link goes to the address (as for an approval). An address another member of the association uses, active or not, is a 409. One audit line, ids only |
| `POST /members/{memberId}/erasure` | admin | `EraseMember` (issue #92, RGPD erasure on request): only an INACTIVE member (else 422); in one transaction `Member.erase` (placeholders, roles reduced to MEMBER) and every join request of that email in the association anonymised, then `CredentialsEraser` deletes the membership and the account if it was the only one. Answers `{member, credentialsErased}`; `false` means run it again to finish (idempotent). Bookings, attendance and payments stay under the id. One audit line, ids only |
| `POST /members/{memberId}/subscriptions` | admin | `AssignPlan` (US-20) |
| `POST /members/{memberId}/activation-links` | admin | `ResendActivationLink` (threat model section 6, P7): always `202 {"status":"RECEIVED"}` whether or not a link was sent (PENDING member: a new link supersedes the old and is mailed to the *account's* address; already activated, disabled account, deactivated or anonymised member: nothing; no membership yet: provisioned again); the work runs through `BackgroundWork`'s `ADMIN_RESEND` lane and re-reads the member first; 30 an hour per association, 3 per member, 6 mails per address (429 `Retry-After`); another association's member is a 404; the body is ignored |
| `GET /subscriptions?paymentStatus=&endingFrom=&endingTo=`, `GET /subscriptions/export?...` | admin | `ListSubscriptionsByPaymentStatus` (US-22), JSON or CSV; the window is on the subscription's end date, at most two years, one year either side of today by default |
| `POST /subscriptions/{subscriptionId}/overdue-marking` | admin | `MarkSubscriptionOverdue` (RN-18) |
| `POST /subscriptions/{subscriptionId}/payments` | admin | `RecordPayment` (US-21, RN-17) |
| `POST /payments/{paymentId}/reversal` | admin | `ReversePayment` (RN-19) |

"Admin" and "coach of the session" are decided by the use cases from the actor's `Member` (D-5), not by the web layer. `RouteInventoryTest`
lists every route as public or authenticated and agrees with `PublicRoutes`; `EndpointErrorMappingWebTest` and
`CrossTenantIdorMatrixIntegrationTest` each fail when an authenticated route has no row.

**Public endpoints.** The public page is built from `PublicAssociationPage`, a whitelist assembled in `GetPublicAssociationService`: the
coach and everything personal stay out (P4). The per-address limits are the filter's (register 3 / h, join 5 / h, page 120 / min); the
per-(association, email) join limit is the service's, counted before any lookup so it cannot tell the three outcomes apart.

**CSV export (US-22).** `SubscriptionCsvWebMapper` writes RFC 4180 CSV with a UTF-8 byte order mark and CRLF rows. A spreadsheet reads a
cell as a formula by its first *real* character, skipping spaces, no-break and zero-width spaces, a byte order mark, newlines, vertical tabs
and form feeds; so the guard looks at the first character that is none of those and, when it is `=`, `+`, `-`, `@`, a tab or a carriage
return, prefixes the whole cell with an apostrophe (OWASP "CSV injection"; one unit test per hiding character). The response is
`text/csv;charset=UTF-8` with `Content-Disposition: attachment`; `nosniff` and `no-store` come from the security headers. Each export logs one
audit line: association, exporting member, status and row count, no names.

**Bounded input and output (S1, S4, M7).** A date a client types (`weekOf`, `startDate`, `paidOn`, `endingFrom`, `endingTo`) must lie
between 2000-01-01 and 2100-12-31 (`@PlausibleDate`, a 400). The payment-status list and its CSV are limited to subscriptions ending in a
window of at most two years (`ListSubscriptionsByPaymentStatusService` checks it, the repository filters on it). The pending join requests
are listed oldest first, at most 100 (`JoinRequestRepository.MAX_PENDING_LISTED`). The member list is capped at 300 with a `truncated` flag and a member's detail shows at most their 100 most recent subscriptions (`subscriptionsTruncated`). Nothing else returns an unbounded list: the week, the
history (three months) and the plan are bounded by time; levels, venues, groups and plans are the association's own configuration, a handful of rows.

**Data minimisation of join requests (S1).** A join request holds a stranger's name, email and phone, and an applicant who is never answered
would otherwise leave them in the database for ever. `PurgeStalePendingJoinRequestsService`, triggered daily at 03:30 Lisbon time by
`JoinRequestPurgeScheduler` (`regi-volley.join-request-purge.enabled`, off in tests), anonymises every request still pending after 30 days with
the erasure design's own transition (`JoinRequest.anonymise`: placeholders for the contact details, closed as withdrawn, consent record and
dates kept), one request per transaction, tenant by tenant.

**Audit lines (M5).** Recording and reversing a payment, granting and revoking a role, deactivating a member and exporting the payment list each log one line with
association, target and actor ids and nothing else (`LogHygieneJourneyIntegrationTest` proves both the lines and the absence of personal data).

**Schema names are unique.** springdoc names a schema after the record's simple name, so two nested records with one name (two `EntryView`s,
two `SlotView`s) collapsed into one schema and `/me/history` published the roster's fields (issue #57). The nested records of the responses
are now `HistoryEntryView`, `RosterEntryView`, `GroupSlotView` and `PublicSlotView` (and, for the admin reads, `GroupEntrySlotView`, `LevelChangeView`, `MemberSubscriptionView`, `PaymentLineView`), and `WebDtoNamesTest` fails when two records of
`infrastructure.web.dto` (nested ones included) share a simple name; `OpenApiContractTest` also fails when a DTO record has no schema of
its own. Name a new nested record after its parent (`HistoryEntryView`, not `EntryView`).

**OpenAPI.** `docs/api/openapi.json` is generated by springdoc from the controllers and request/response records, plus a test-only
customiser (title, the bearer scheme, `security: []` on exactly the `PublicRoutes`, the shared error responses). springdoc is a **test-scope**
dependency (springdoc and swagger-core are on the test classpath only, never in the packaged application): `OpenApiContractTest` switches its endpoint on in its own context, regenerates the document and fails when the committed file
differs, so it cannot drift (`./mvnw test -Dtest=OpenApiContractTest -Dopenapi.update=true` rewrites it). The running application has no
documentation endpoint and no swagger-core, so there is nothing to switch off in production; moving springdoc to compile scope and enabling
it under profile `dev` is a one-line change if a live endpoint is ever wanted (its routes would then need rows in `RouteInventoryTest`).

## 15. Frontend (issue #45, epic #44)

A mobile-first PWA in `frontend/`: React + Vite + TypeScript (`strict`), Tailwind CSS + shadcn/ui, React Router (data router),
TanStack Query for server state. All UI text is English. The client shows what the API answers and re-implements no business rule
(booking windows, deadlines, roles); tenant and identity come only from the token, so no request carries an association id, a role
or a version.

**Structure.**

| Path | Holds |
|---|---|
| `src/api/` | `schema.gen.ts` (generated, never edited), `errors.ts` (`ApiError`, `toApiError`, `unwrap`) |
| `src/auth/` | `session.ts` (tokens, refresh, the authenticated client), `AuthProvider` + `useAuth`, route guards |
| `src/app/` | providers, the `QueryClient`, the route table |
| `src/features/` | feature folders: `association/` (public page, join, register), `account/` (activate and reset password, forgot password), `sessions/` (the week, book, cancel), `plan/` (My plan, the credit note), `history/` and `coaching/` (the staff's week, the roster and attendance, cancel a session, change the seats), `admin/` (the administrator's screens: `joinRequests/`, `members/`, `setup/` with `levels/`, `venues/`, `groups/` and `plans/`, and `payments/`) |
| `src/pages/`, `src/layout/`, `src/components/` | the F1 screens (login, 404, privacy, the account-link loader), the shell (header, account menu, bottom bar), shared components (`QueryState`, `ErrorAlert`); `components/ui/` holds the shadcn/ui sources, `components/form/` the form kit (see *Screens*) |
| `src/pwa/` | the service-worker update store, its "reload" notice and the registration glue |
| `src/lib/` | small helpers (`fragment.ts`, `email.ts`, `privacy.ts`, `usePageTitle.ts`, `utils.ts`) |
| `src/styles/shadcn.css` | shadcn's stylesheet, vendored (see *Dependencies*) |
| `src/i18n/` | the two language catalogues (`en.ts`, `pt.ts`), the `t` proxy, the provider and the language switch (see *Languages*) |
| `src/index.css` | the theme: design tokens of the "Rede" identity (colours, Archivo, radius) for light and dark mode (see *Visual identity*) |
| `src/test/` | the MSW server, handlers and the `renderApp` helper |
| `e2e/` | Playwright specs against the real backend |

**Visual identity ("Rede").** Deep blue and the yellow of an indoor ball. Every colour is a CSS custom property in
`src/index.css`, defined once on `:root` and redefined under `prefers-color-scheme: dark` (dark mode follows the OS; the
`dark:` variant is that media query). Components use the tokens only (`bg-primary`, `text-success`, `bg-warning-soft`, ...),
never Tailwind palette colours, so a change of identity is a change of one file. Beyond shadcn's set: `header` (the app bar,
deep blue in both modes), `highlight` (ball yellow: the brand mark and the active tab, never body text) and
`success`/`warning`/`danger-soft` for booking states. Type is Archivo (variable, self-hosted). Buttons are pills; cards
use the larger radius. The mark is `components/BrandMark.tsx`, also drawn in `public/favicon.svg`.
Every card-like block uses the `surface` utility (defined once in `src/index.css`; padding stays with the caller), and
session availability is shown by `components/SeatsMeter.tsx`, a decorative bar over the line that says it in words.
**Wide screens.** From the `md` breakpoint (768 px) the sections bar moves from the bottom edge into the header (the same
`<nav aria-label="Sections">` element, restyled, so there is one landmark at every width), the header content is
centred in a `max-w-5xl` row, and the reading column widens from `max-w-md` to `max-w-xl`.

**Languages (i18n).** The app is in English and European Portuguese (NFR *Usabilidade*). No library: `src/i18n/en.ts`
is the source catalogue (nested plain strings, functions for texts that carry a value or a plural), `pt.ts` is typed
`Catalog`, so a missing or misshapen key fails `tsc`. Code reads texts through the `t` proxy (`t.nav.sessions`,
`t.errors.minutes(15)`), from components and plain functions alike. The language is the saved choice, else the
browser's (`pt*` gives Portuguese), else English (`i18n/locale.ts`); it is kept in localStorage (`regivolley.locale`,
a language code and nothing personal: the one exception to the no-storage lint rule). `I18nProvider` switches it:
it sets `<html lang>`, saves the choice and remounts the app under a new key, so every text is read again. The top bar
has the switch (`LanguageSwitch`, the language's name from a tablet up, its code on a phone), next to the theme choice
(`ThemeSwitch`), on every screen (issue #126). Dates keep Lisbon time and follow the language for words (`lib/lisbon.ts`: "Terça-feira,
14 de julho"); euros follow it too (`lib/money.ts`: "50,00 €"). Tests run in English: `test/setup.ts` resets the language
after each test. Every API call sends `Accept-Language` with the language shown (`auth/session.ts`: `en-GB` or `pt-PT`), so
the API's own messages arrive in it (section 12, *Language of the messages*), and the API remembers it for the member's emails
(section 8, *The language of a person's emails*).

**Client generation.** `npm run api:generate` turns `docs/api/openapi.json` (kept in sync with the controllers by
`OpenApiContractTest`) into `src/api/schema.gen.ts` with openapi-typescript. Requests go through openapi-fetch, so paths,
parameters, bodies and responses are typed from the contract and never written by hand. `npm run api:check` regenerates in memory
and fails when the committed file differs; CI runs it.

**Auth** (section 11, threat model D-7, D-7a, D-7b). `createAuthSession` owns the session:

- **Token storage.** The access token lives in a closure only: never `localStorage`, `sessionStorage` or IndexedDB. ESLint forbids
  those globals and the same properties on `window`, `globalThis` and `self`. A reload loses the token and the start-up refresh
  gets a new one.
- **Cookie routes.** The refresh token is the `__Secure-rt` HttpOnly cookie, which the browser sends to `/api/v1/auth` only.
  `POST /auth/refresh` and `/auth/logout` are called same-origin with `Content-Type: application/json` (required by
  `CookieEndpointGuardFilter`) and never with a bearer header.
- **Bearer only to our API.** `session.api` is the client for every other call. It attaches `Authorization: Bearer` only when the
  request URL is on the page's own origin and its path starts with `/api/`; anything else throws before a byte is sent. Both
  clients send `redirect: 'error'`, so no API answer is ever followed somewhere else.
- **401 handling.** On a 401, `session.api` refreshes and retries that request once. If the retry gets a 401 too, a token the API
  issued a moment ago was refused (member deactivated, stamp rotated), so the session ends and the guards go to `/login`.
- **Refresh concurrency.**
  - In a tab, the refresh is single-flight: concurrent 401s share one `POST /auth/refresh`. A 401 whose token another request
    already replaced retries without refreshing again; a second refresh would present a rotated token, which the API treats as
    reuse (D-7).
  - Across tabs, every refresh runs inside the `rv-refresh` Web Lock (`navigator.locks`). A second tab waits for the first and then
    presents the rotated cookie, instead of racing it and being refused inside the API's 10-second grace window.
  - Where Web Locks are missing (no current browser), refreshes are only serialised per tab. A delayed retry of a refused refresh
    was rejected: it would delay every anonymous start-up by a second.
- **Refresh failures.** A refresh answered 400 / 401 / 403 ends the session. A transient failure (network, 429, 5xx) keeps a
  running session and returns the original error to the caller. On start, any failure means anonymous.
- **Sign-out epoch.** Every sign-out bumps an epoch. A refresh that was in flight when the user signed out discards its answer, so
  it cannot sign them back in.
- **`login`** stores the token from `POST /auth/login`.
- **`logout`** forgets the token at once, then reports whether the server confirmed (204). If it did not, the device's refresh
  family may still be valid, so `/login` shows "Could not sign out on the server — try again" with a *Try again* button (the call
  needs only the cookie).
- **`logoutAll`** (bearer) signs out locally only when the server confirmed. Otherwise the user stays on the page and sees the
  error.
- **`AuthProvider`** exposes the status (`unknown` until the start-up refresh answered, then `authenticated` or `anonymous`), the
  client, the actions and `logoutFailed` through `useAuth`. On every status change, sign-in included, it cancels the running queries
  and clears the query cache before the next user's pages render. The first answer after start-up (`unknown` to anything) changes
  no user, so what a public page loaded meanwhile is kept instead of fetched twice.
- **Guards.** `RequireAuth` sends an anonymous visitor to `/login` and remembers the page. `PublicOnly` sends a signed-in user back
  there only if `new URL(from, location.origin)` stays on this origin (no open redirect through `//evil.com` or `/\evil.com`).
  Both show a loading state while the status is unknown.

**Errors.** Every failed call becomes an `ApiError` with `status`, `code`, `message`, `fields` and `requestId` from the API's one error
body.
- **Message shown:** the API's own message for a 4xx, in the app's language (those messages never quote input); generic text for a 5xx or for a
  body that is not the API's shape.
- **Reference:** the request id is shown so a user can quote it to support.
- **No connection:** an unreachable server is `NETWORK_ERROR`.
- **Retries:** TanStack Query retries no 4xx.

**Account links** (D-11).
- The loaders of `/activate` and `/reset-password` call `takeFragmentToken` before the page renders. It reads `token` from the
  fragment, removes the whole fragment with `history.replaceState` (keeping the path, the query string and the router's history
  state) and returns it in a one-shot holder (`take()` gives the token once, then `null`): the router keeps loader data while the
  route is shown, so the token is not left in it. The form takes the token once into its own state. It lives in memory only and
  is never rendered.
- These routes never revalidate. A second emailed link opened in the tab that still shows the first changes the fragment alone
  (no page load, no loader run), so the form listens to `hashchange`, scrubs that token the same way and starts over with it,
  even when it is the same link again. While a password is being sent the new link is scrubbed and ignored, so the attempt in
  flight is never replaced under the user's eyes.
- A browser router starts from `/activate#token=...`, and `router.state.location.hash` keeps the fragment (`history.replaceState`
  does not update it, and a hash-only navigation sets it). The page therefore replaces its location with the bare path
  (a hash removal runs no loader), so no token survives in the router; a test pins this.
- `index.html` sets `<meta name="referrer" content="no-referrer">`, and the app loads no third-party resource at all (the font is
  self-hosted from `@fontsource-variable/archivo`).
- The forms (`features/account/PasswordLinkPage.tsx`) POST the token in the **body** only, through the public client. It is never
  in a URL, a query key or the DOM, and is cleared from the form's state once the API accepted it or answered `INVALID_LINK`.
  Every form is `method="post"` as insurance: if one were ever submitted without the script, nothing typed would reach an address.

**Screens** (F2, issue #46). Public routes are open to everyone, signed in or not; `login`, `register` and `forgot-password` are
`PublicOnly` (a signed-in user goes home); `/` stays the authenticated home (the dashboard) and sends an anonymous visitor to `/welcome`.

| Route | Screen | API |
|---|---|---|
| `/a/:shortName` | the association's public page: contact, levels (lowest first), groups with the Lisbon weekly schedule, its upcoming events, venues; 404 is a friendly page; "Want to try it?" | `GET /public/associations/{shortName}`, `GET /public/events?association=` |
| `/events` | the events of every association, by district and days (`?district=&from=&to=`), each with its organiser (linking its page) and a sign-up link or email; linked from the header for visitors and from the footer | `GET /public/events` |
| `/a/:shortName/join` | join request (name, email, phone, RGPD consent); a 202 always shows "If this email can join, the association will review your request" | `POST .../join-requests` |
| `/register` | register an association: live preview of the public address, levels (add, remove, reorder; the first is the entry level), founder, consent; 201 shows "Check your email to activate your account" | `POST /public/associations` |
| `/login` | sign in, with links to `/forgot-password` and `/register` | `POST /auth/login` |
| `/activate`, `/reset-password` | new password and confirmation, from the emailed link | `POST /auth/activate`, `POST /auth/password-resets` |
| `/forgot-password` | always the same confirmation for a 202 | `POST /auth/password-reset-requests` |
| `/privacy` | the privacy policy (a stub, see below) | none |

- **Public client.** `useAuth().publicApi` (`session.publicApi`) calls every public route: no bearer header and no refresh on a
  401. Only authenticated calls use `api`.
- **Form kit** (`components/form/`). `TextField` ties label, hint and error together (`aria-describedby`, `aria-invalid`);
  `ErrorSummary` is a focusable `role="alert"` that takes focus on every failed attempt and lists each control at fault as a button
  that focuses it; `Confirmation` replaces a form with a `role="status"` whose heading takes focus. Forms are `noValidate` with
  their own checks (required, email shape, passwords match) and `maxLength` equal to the API's request limits; every other rule is
  the API's.
- **Reading an error** (`problems.ts`). The API names a field two ways: a 400 by request property (`levelNames[0]`), a 422 by the
  rule's label (`short name`). `normaliseFieldName` makes both one key, and each form maps keys to control ids. A 422 shows the
  API's English message on that control; a 400 only marks the controls (its message is a generic "Invalid request"); a field with
  no control (the register form's ambiguous `email`) and a 422 without a field (consent refused) go to the summary; a 409 on
  registration is a short-name conflict on that field; a 429 says "Please wait 15 minutes" from `Retry-After`; a 5xx is generic text
  and the request id.
- **Uniform answers.** The join and forgot-password pages show one confirmation for every 202 and never mention membership or
  accounts (D-14, D-10); the activation page says only "invalid or has expired" for a dead link and "ask your association to
  resend it" (resending is an admin action, P7).
- **Consent at activation (#41).** The activation page always shows the privacy policy checkbox and sends `policyVersion`. The API
  records it only for a member an administrator added (who has no consent yet) and refuses their activation with a 422 on `consent`
  until it is ticked, without spending the link; a member who consented on a join request or on registration keeps that consent.
  `members.consent_given_at` / `consent_policy_version` are nullable since V10, both set or both null.
- **Privacy policy version.** `src/lib/privacy.ts` holds `POLICY_VERSION` (`2026-01`), sent as `policyVersion` with every consent
  and named in the checkbox label, which links `/privacy` in a new tab so the form is not lost. `/privacy` is a stub that says what
  the app does today; the final legal text replaces it and bumps the version. `PrivacyPage.test.tsx` pins a hash of the text per version and fails
  when the text changes without a new `POLICY_VERSION`. The API stores the version and does not validate it.
- **Public text is text.** The association's name, venues and contact email are typed by visitors: they render as text only (no
  HTML), and the contact email is a `mailto:` link only when it is a plain address.

**Member screens** (F3, issue #47). All are behind `RequireAuth`; the shell shows a bottom bar (*Home*, *Sessions*, *My plan*,
*History*, then *Coaching* and *Admin* by role; *History* gives its place when both are shown, so the bar never holds more than
five) and an *Account* menu (*Sign out*, *Sign out on all devices*) to signed-in members only.

| Route | Screen | API |
|---|---|---|
| `/` | the dashboard (issue #126): a greeting, the next booked session of this week or next (linking its detail) or *Book a session*, the current plan in a line, then a shortcut to every feature, grouped *For you* / *Coaching* (COACH or ADMIN) / *Administration* (ADMIN: the four everyday screens and a link to `/admin`) | `GET /me/profile`, `GET /sessions?weekOf=` (two weeks), `GET /me/plan`, `GET /me` |
| `/sessions` | this week's sessions grouped by Lisbon day, with venue and the member's waitlist place; previous / next week in `?week=` (not before this week, at most 8 weeks ahead); book, cancel | `GET /sessions?weekOf=`, `POST /sessions/{id}/bookings`, `POST .../bookings/{id}/cancellation` |
| `/me/plan` | subscriptions: plan, type, validity, credits or sessions left, payment status, overdue warning | `GET /me/plan` |
| `/me/history` | last three months as the API orders them, group, venue and status per booking, this month's no-shows and the near-the-limit warning | `GET /me/history` |
| `/account` (from the *Account* menu) | *Details*: name and phone (the sign-in email shown, not editable); *Password*: current, new and confirmation. A change keeps this device signed in with the new token (`AuthSession.changePassword`) and signs out every other one; *Your data*: *Download my data* saves the API's JSON file as is (`lib/download.ts`) | `GET` / `PUT /me/profile`, `POST /auth/password-change`, `GET /me/data-export` |

- **Lisbon time** (`lib/lisbon.ts`). Every instant is formatted with `Intl.DateTimeFormat` and `timeZone: 'Europe/Lisbon'`; calendar
  days are `YYYY-MM-DD` strings moved on UTC dates at midday, so neither the device zone nor a clock change shifts them. "This week"
  is the Monday of today's *Lisbon* date (a phone in Los Angeles on Sunday night asks for the Lisbon week that has begun). Tests run
  under other `TZ` values.
- **Two taps, decided.** Tap 1 is *Book* on the card, tap 2 is *Confirm booking* in a bottom sheet (`BookDialog`) that shows the
  session, "You'll use 1 credit (N left)" when every plan covering that day is made of credits (a mix says "may", unlimited and weekly
  plans say nothing: the API does not say which subscription a booking charges), and the waitlist warning when no seat is free. One
  tap was rejected: a scrolling list books by accident and a late cancellation costs a credit; two taps is the product goal and
  this sheet is the only place the member learns what a credit does. Focus starts on *Confirm booking*, so Enter-Enter books.
- **The server decides, the client shows.** Nothing is optimistic: the sheet closes on the API's answer and a notice (`role=status`,
  focused, because the Book button has turned into Cancel) says confirmed or "number N on the waitlist". A booking, a cancellation
  or a refusal invalidates `sessions`, `plan` and `history`. *Book* is offered whenever the member has no booking, even when
  `bookingOpensAt` is in the future (shown as "Booking opens ..."): the API decides on submit.
- **Refusals.** Every refusal of a booking or of a cancellation carries a stable `reason` next to the code (`BUSINESS_RULE_VIOLATION`
  422, or `CONFLICT` 409 for `DUPLICATE_BOOKING`); `toApiError` reads it into `ApiError.reason` (typed as the contract's enum). The
  sheet shows the API's message verbatim (`ErrorAlert`, with the request id), then `bookingAdvice.ts` adds what to do next, keyed on
  the reason and never on the message text. Its table is a `Record<RefusalReason, Advice>`, so a reason added to the contract breaks
  the type check until it is handled; a reason the client does not know (a newer backend) or none at all gets no advice and the
  member sees the API's message alone. The sheet stays open so the member can read it, retry or close it.
- **Cancelling.** An `alertdialog` whose safe answer (*Keep booking*) has the initial focus. `GET /sessions` gives each line the
  member's own `myBookingId`, so Cancel works after a reload and from any device; the client keeps no booking ids. The dialog compares
  the moment it opened with the line's `freeCancellationUntil` (an instant; the deadline itself is still free) and says "Cancelling now
  is free. You can cancel for free until Tue 14 Jul, 14:30." or "Cancelling now counts as a used session (late). Free cancellation
  ended ..." with the deadline in Lisbon time; a waitlisted booking is always free; a missing or unreadable deadline claims nothing.
  This is information only (the API is the authority, and its clock may differ): the outcome after the call (`late`,
  `creditRefunded`, `promotedCount`) is shown as the API reports it, and a refusal (`CANCELLATION_CLOSED`) is shown in the dialog.
- **What a card and a history entry show.** The session card shows the venue (`venueName`, left out when the API leaves it out) and,
  for a waitlisted booking, "You're number N on the waitlist" (`waitlistPosition`). History entries (`HistoryEntryView`) show the
  group name and venue. The generated types are used as they are; `toSession` and `toEntry` only read the optional fields into a
  type where ids and dates are not missing.
- **Sign-out and calls in flight.** Signing out or changing user cancels and clears every cached query, and a mutation only
  invalidates queries, so an answer that arrives after sign-out leaves nothing of the previous user behind. The "sign out on all
  devices" error shows only while signed in, is reset on every user change and on a new attempt, and the menu item is disabled while
  it runs.
- **Reading responses.** The generated types make every field optional, so `toSession`, `toPlan` and `toEntry` read each response
  once into a type with nothing missing: a row with an unreadable date (`lib/dates.ts`) is dropped like any bad row, a payload that
  is not a list is empty (`Array.isArray`), and the status and type words (the API's text) are looked up in a `Map`, so an unknown
  word is shown as written.
- **Failures and size.** Every route screen except the shell, the guards, sign-in and the 404 page is a lazy route (the first
  download is the shell, under Vite's 500 kB chunk warning; the service worker precaches every chunk). The pages sit under an
  `errorElement` (`pages/RouteError.tsx`: "Something went wrong" and a full reload, no error detail), so a render error or a failed
  chunk load keeps the header and the bar instead of blanking the app; the shell has one too.
- **Shared states.** `QueryState` gives My plan and History the same loading skeleton (`role=status` with a name), error with *Try
  again* and data; the week has its own skeleton, empty state ("No sessions this week") and error.

**Coaching screens** (F4, issue #48). Behind `RequireAuth`, for coaches and administrators; the shell shows *Coaching* in the bar
(a fourth entry) only for them.

| Route | Screen | API |
|---|---|---|
| `/coaching` | the staff's week grouped by Lisbon day (a coach sees the sessions they coach, an administrator all of them): group, time, venue, status, "N of M confirmed", waitlist, and "N attended · N no-show · N to mark"; previous / next week in `?week=` (12 weeks back, 8 ahead) | `GET /coaching/sessions?weekOf=` |
| `/coaching/sessions/:sessionId` | the roster (seats in booking order, then the waitlist in promotion order, names only), the attendance form, *Change seats*, *Change time* and *Cancel session* | `GET /sessions/{id}/roster`, `PUT .../attendance`, `POST .../cancellation`, `PUT .../capacity`, `PUT .../schedule` |

**Session detail** (issue #124). `/sessions/:sessionId`, behind `RequireAuth`, opened from the *Details* link of each card of the week: when and where, the coach, "N of M seats taken" and the waitlist size, *Who is coming* (the short names in booking order, the caller marked *you*) and the coach's message with who wrote it and when. When `canEditNote` is true the message can be added, edited (the form starts from its text, counts to 1000) or removed; a 422 lands on the field. After a write or a removal the detail is read again. The link back goes to the Lisbon week of the session. Tests: MSW (`SessionDetailsPage.test.tsx`).

- **Who sees the section.** `GET /me` carries the member's `roles` (issue #62), so the shell offers *Coaching* when they include COACH
  or ADMIN (`useMe`, `useIsStaff`) and makes no request to the coaching list for it. `useMe` (`auth/useMe.ts`) reads the answer once
  into the known role words (an unknown word is dropped), does not retry (the shell must not wait on it), reads again when the page
  comes back in front (`refetchOnWindowFocus`), so a revoked role stops being offered, and goes with the rest of the cache whenever
  the user changes. **No flicker:** the bottom bar is rendered only once `/me` has settled (answered or failed), so it appears once, in
  its final shape (three or four entries), instead of a fourth entry arriving later; a failure means "no roles known" and the bar shows
  the member's three. This is a display decision, not a boundary: every operation is decided again by the API, and a member who types
  `/coaching` gets "Coaching is for coaches and administrators." (the list's 403).
- **The flags decide the buttons.** `canMarkAttendance`, `canCancel` and `canChangeCapacity` come with each line, so the client holds
  no rule about starts, deadlines or marks: *Mark attendance* (otherwise *Roster*), *Change seats* and *Cancel session* show when
  the flag is true; a `CANCELLED` line has neither counts nor actions. The attendance line shows when the API allows marking or
  something is marked, never from a client clock. The flags are information only: each operation answers 403, 409 or 422 on submit and
  its message is shown as the API wrote it (`ErrorAlert`, with the request id). Refusal `reason`s exist only for bookings, so there
  is no advice table here.
- **The detail page gets the flags with the roster.** `GET /sessions/{id}/roster` carries `coaching`, the session's own line (counts and
  the three flags), so the page makes one request and the roster page asks for no week list. The link back goes to the Lisbon week of
  `roster.startsAt`. A response without a readable line leaves the roster read-only (no marking, no actions). The roster is read again
  after every staff action, so the flags follow what the action changed.
- **Attendance.** Each seat holder still `CONFIRMED` gets two big radio buttons (*Attended*, *No-show*) in a fieldset named after the
  person, so the arrow keys and screen readers work; *Mark everyone as attended* sets all of them in one tap. *Save attendance (N)*
  sends one `PUT` with exactly the chosen entries (the API applies the batch all or nothing); nothing chosen is "not marked yet" and
  is left out. A refusal keeps the choices so the coach can retry. The answer is shown as a notice (attended, no-show, and how many
  members reached the no-show limit and were warned, `warnedCount`) and the roster and the week are read again. Already-marked people
  show a badge and no toggle.
- **Cancel session.** A dialog with a required *Reason* (blank is refused in the dialog before anything is sent; at most 500
  characters, the API's limit), the warning "N members will be notified and their credits refunded" (confirmed plus waitlisted, from
  the line's counts) and focus on the reason. A refusal stays in the dialog; the outcome is "Session cancelled. N bookings were
  cancelled and N credits refunded." from `bookingsCancelled` and `creditsRefunded`.
- **Change seats.** A number input with the current value (1 to 1000, the API's limits) and the explanation that raising it moves
  people up from the waitlist. A 422 (below the confirmed) is shown on the field, which takes focus; the outcome is "Seats changed to N.
  M people moved up from the waitlist." from `promotedCount`.
- **After a staff action** `coaching`, `roster`, `sessions`, `plan` and `history` are invalidated, also after a refusal (the page may
  be stale): a cancellation refunds credits and a raise promotes members.
- **Focus.** The dialogs have no Radix trigger: the control that opened one gets focus back on *Keep session* / *Not now*, and the
  notice (`role=status`, focusable) after an outcome, because the button may be gone. `useStaffActions` holds this for both screens.
- **Testing.** The shared MSW server answers `GET /me` with a plain member by default (`meAs()` in `test/fixtures.ts`), so every test of a
  signed-in screen keeps working; a coach or administrator test overrides it with `meAs('COACH')`. The navigation tests pin: the roles decide
  the entry, the coaching list is not requested for it, the bar appears only after `/me` settles, a failure and an unknown role leave three
  entries, and a revoked role disappears when the page is back in front. The roster tests serve the roster alone and fail if the week list is asked for. `e2e-csp` also drives the coaching dialogs and the roster under the CSP.

**Admin screens** (F5a, issue #49). Behind `RequireAuth`, for administrators; the shell shows *Admin* in the bar (a fifth entry, after *Coaching*) only when `GET /me` lists ADMIN (`useIsAdmin`, same rules as *Coaching*: display only, the bar waits for `/me`, a revoked role disappears when the page is back in front). Setup (F5b, below) added four links to the home and routes under `/admin/setup`; payments (F5c, below) added `/admin/payments` and `/admin/subscriptions/:subscriptionId`.

| Route | Screen | API |
|---|---|---|
| `/admin` | the section's home: a link to each admin screen; a member who types the address gets "Administration is for administrators." | `GET /me` only |
| `/admin/join-requests` | pending requests oldest first (name, email, phone, when asked, in Lisbon time); *Approve*, *Reject*; a note when the API's cap of 100 is reached | `GET /join-requests`, `POST /join-requests/{id}/approval`, `.../rejection` |
| `/admin/members` | search (`?q=`, debounced) and status filter (`?status=`); level, role badges, status, "Not activated"; a notice when `truncated` | `GET /members?status=&q=` |
| `/admin/members/:memberId` | contact, level (change, history), roles, account activation, subscriptions (each opens its payments; *Assign plan* for an active member), deactivation, then *Erase personal data* | `GET /members/{id}`, `GET /levels`, `PUT /members/{id}/level`, `PUT` / `DELETE /members/{id}/roles/{role}`, `POST /members/{id}/deactivation`, `POST /members/{id}/erasure`, `POST /members/{id}/activation-links` |

- **Who sees what.** The lists answer 403 to anyone else and the screens then say "Administration is for administrators." (`forbidden.ts`); nothing is decided from the roles in `/me` except which entry to offer and the home's message.
- **Confirm before consequences.** *Approve*, *Deactivate member* and giving or taking the administrator role are `alertdialog`s (`ConfirmDialog`: focus on the safe answer, the dialog stays open until the API has answered, so a refusal is read where the question was asked, with its request id). Approval says it "creates the member at the entry level and emails them an activation link"; deactivation says future bookings are cancelled (credits given back, waitlists move up), the member can no longer sign in or book, history is kept and an administrator can reactivate them later (*Reactivate member* on the member page, no question: it loses nothing; cancelled bookings stay cancelled). *Add member* opens a sheet (name, email, phone, level, coach) and then the new member's page; the person gets an activation link and ticks the privacy policy on the activation page themselves (#41). *Reject* is a dialog with an optional reason (500 characters, the API's limit): the API stores it with the request and does not put it in the applicant's email, and the dialog says so. Coach is granted and revoked with one tap, no question. MEMBER is every member's role and is not offered (the API would accept granting it and refuses revoking a member's last role with 422).
- **Last administrator.** Revoking ADMIN from, or deactivating, the last active administrator is a 409 `CONFLICT`: its message ("The association must keep at least one active administrator") is shown verbatim in the dialog, with the reference. Refusals on the admin operations carry no `reason` (only booking refusals do), so there is no advice table: the message is all there is. A role change refused on the page itself (revoking a member's last role, 422) shows in the Roles section.
- **Outcomes in the API's words.** Approve: "<name> is now a member. An activation link was emailed to them." with a link to the new member (`memberId` of the answer). Deactivate: "N future bookings were cancelled", and when `failedSessionIds` is not empty a warning with the number of sessions and a *Cancel the remaining bookings* button, which repeats the call (the API retries exactly the sessions that failed; the mutation lives in the page body because the section with the first button is gone once the member is inactive). Resend: always "If <name> has not activated yet, a new activation link is on its way." (the 202 is uniform on purpose, P7); a 429 shows the wait. *Resend* is offered only to an active member whose `accountActivated` is false (an inactive member gets nothing from the API).
- **Search in the address.** `?q=` and `?status=` hold the list's state, so reload, back and shared links agree; typing is written to the address (`replace`, no history entry per key) after a 300 ms pause, which is also when the API is asked (the previous list stays on screen meanwhile, `keepPreviousData`). A status the client does not know is "all". Opening a member passes the list's query string in navigation state and *Back to Members* returns to it; only a string starting with `?` is taken from that state.
- **Level.** A native `<select>` (the platform picker; accessible and best on a phone) of `GET /levels` in the API's order with the entry level marked; *Change level* is enabled for a different choice and sends only `{levelId}`. "The new level applies to bookings made from now on" is the API's rule (RN-20), shown, not enforced. The history is shown newest first with who changed it (Lisbon time).
- **Erasure** (RGPD, issue #92). A deactivated member who is not anonymised gets *Erase personal data*: the dialog says it cannot be undone and sends `POST /members/{id}/erasure`; when the answer says the sign-in account could not be removed yet, the notice offers *Try again* (the erasure is idempotent and finishes that step).
- **Anonymised members** (RGPD erasure) are read-only: no contact, level form, roles, account or deactivation; the level history and subscriptions stay. The list never contains them (the API leaves them out).
- **Money.** Subscriptions show "€paid of €price paid" from cents (`lib/money.ts`); the API names no currency and the product serves Portuguese associations, so euros are assumed.
- **After an action** the member, the list and the pending requests are read again (also after a refusal); a role change also reads `/me` (it may be one's own); a deactivation also refreshes the booking screens it changes (`coaching`, `roster`, `sessions`, `plan`, `history`).
- **Testing.** MSW tests per screen (navigation by role, lists, search and filter in the address, approve / reject, level, roles including the last-administrator refusal, deactivation including the partial failure, resend, anonymised, empty / error / 403 states); `e2e-csp` opens the approve, reject, administrator and deactivate dialogs and the level picker under the CSP; the E2E journey is in *Testing*.

**Setup screens** (F5b, issue #49). Behind `RequireAuth`, for administrators; linked from the Admin home. Each is a list with *Add* and *Edit* in bottom sheets (`FormSheet`, a Radix dialog: centred from `sm` up), so the list stays behind the form and a phone keeps its place.

| Route | Screen | API |
|---|---|---|
| `/admin/setup/levels` | the levels lowest first, the entry level marked; add, rename, move up / down, *Make entry level* | `GET` / `POST /levels`, `PUT /levels/{id}`, `PUT /levels/order`, `PUT /levels/entry-level` |
| `/admin/setup/venues` | name, address, courts; add, edit, delete | `GET` / `POST /venues`, `PUT` / `DELETE /venues/{id}` |
| `/admin/setup/groups` | the groups (`?archived=1` adds archived ones); add, edit, archive, *Add session* (one outside the schedule, `POST /training-groups/{id}/sessions`) | `GET /training-groups?includeArchived=`, `POST /training-groups`, `PUT /training-groups/{id}`, `POST .../archival`, and `GET /members?status=ACTIVE` for the coach picker |
| `/admin/setup/plans` | name, type, terms, price, allowed levels; add, edit | `GET` / `POST /plans`, `PUT /plans/{id}` |

`/admin/setup` itself redirects to `/admin`. A member who types an address gets "Administration is for administrators." from the list's 403.

- **One shape for every form.** `FormSheet` (title, description, the error summary, the fields, *Cancel* and a submit button) is rendered inside a `Dialog` only while it is open, so every opening starts with fresh state; the mutation lives in the sheet, so a previous refusal is never shown again. The sheet stays open until the API has answered. The browser checks only what the API would also refuse and what it can say better (required, whole numbers within the API's limits, the price shape), and the checks share `useFormProblems`: the browser's problems win over the API's answer to the last send, and the error summary takes focus once per attempt. The API's field names are mapped by `normaliseFieldName` to controls (a 400 names the request property, a 422 the rule's label, e.g. `venue name`); a rule with no field (a name already used, overlapping slots, a coach who cannot coach, a venue in use) goes to the summary in the API's words with its reference. `SelectField` takes an `error` like `TextField`.
- **After a change** `useSetupMutation` invalidates the lists that show what changed, also after a refusal (the page may be stale): level names appear in members, groups and plans; a venue's `inUseByActiveGroup` follows groups; the coach picker is a `members` query.
- **Levels** (US-03, RN-20, RN-21). Reordering is two buttons per level (*Move X up / down*, disabled at the ends, no drag-only control); the whole order is sent (the API refuses a list that misses a level), focus is put back on the moved level's button and an `aria-live` line says "X moved up: now 2 of 3." *Make entry level* is one tap with a notice that says new members start there. The screen explains that members book groups that accept their level or a lower one; the API decides.
- **Venues** (US-02). *Delete* asks first (`ConfirmDialog`). `inUseByActiveGroup` disables the button with a visible reason (`aria-describedby`), and the API still decides: a refusal (a group was created meanwhile) is shown in the question. The venue of a group cannot be changed by an edit (the API's `EditTrainingGroupRequest` has no `venueId`), so a group's sheet shows it fixed, with the reason.
- **Training groups** (US-09, RN-01, RN-02, RN-21). The sheet has the name, accepted levels (checkboxes in a fieldset, at least one), venue, weekly slots, seats and coach. Slots are rows (a fieldset each: day, `<input type="time">` for the Lisbon start time, length in minutes), added and removed with buttons, from 1 to 14 rows and 1 to 240 minutes (the API's limits); overlapping slots are the API's to refuse, and its message is shown with the typed values kept. Seats: 1 to 1000, with the hint that a multiple of 6 is usual (12 is two teams on a court) and the coach takes no seat (RN-02); nothing enforces a multiple. The coach picker lists the active members holding COACH from `GET /members?status=ACTIVE`; the API has no role filter and caps that list at 300, so the sheet says when the list was cut ("a coach may be missing") and keeps the group's current coach selectable even if the role was since removed (the API then explains the refusal). With no venue or no coach the sheet says so and links to where to add one. Archiving asks first and says it stops new sessions, leaves existing sessions and bookings untouched, cannot be undone in the app, and that an archived group cannot be edited (so *Edit* is not offered for it). Saving says "Sessions for this group appear after the next daily generation": the generator has no HTTP route, so a saved group has no sessions until the scheduled run.
- **Plans** (US-19, RN-13, RN-14). The fields follow the type, and only those are sent: unlimited has none; *N per week* has sessions per week (1 to 7); a pack has credits (1 to 1000) and validity days (1 to 3650); a single session has validity days and is sent with `credits: 1`, because the API insists on exactly one. The price is typed in euros and read by `parseEuros` (`lib/money.ts`) as exact cents from the digits (a point or a comma, at most two decimals, at most €1,000,000.00 as the API's `priceCents` limit), never as a floating point (0.1 * 100 is 10.000000000000002; tests pin 0.10, 0.20, 19.99, 1.15). Allowed levels are checkboxes; none ticked means every level, and the sheet says so. Editing a plan says existing subscriptions keep the price and terms they bought (the API snapshots them). A plan cannot be deleted (the API has no route).
- **Testing.** MSW tests per screen with a stateful fake of the API (the lists, every operation, the refusals above, field errors on the right control, the 403 and error states), tests of the money and number helpers and of each read model, and `e2e-csp` opens the rename sheet, the venue form and question, the group form with slot rows and pickers and the archive question, and the plan form under the CSP. The E2E journey is in *Testing*.

**Association settings** (`/admin/settings`, linked from the Admin home). One form, saved at once with `PUT /association`: the details (name, optional NIF, locality, contact email; the public address `/a/<short name>` is shown and cannot change) and the booking rules, each a whole number with its limits and what it does: bookings open N days before a session (RN-03), cancelling is free until N hours before (RN-10, 0 = until the start), N no-shows in a month warn (RN-11), sessions are created N weeks ahead (RN-01). The form says the new rules apply from now on, also to the cancellation deadline of bookings already made. The browser checks only what the API would also refuse (required text, whole numbers within the limits); a 422 names the rule by its label (`booking window days`) and lands on its field. After a save the week, the coaching list and the rosters are read again, since their deadlines follow the rules. Tests: MSW (read, send, limits, a refusal on its field, 403).

**Payment screens** (F5c, issue #49). Behind `RequireAuth`, for administrators; *Payments* is linked from the Admin home and each subscription of a member opens the same screen.

| Route | Screen | API |
|---|---|---|
| `/admin/events` | the association's events, upcoming then past; *Publish event*, *Edit*, *Cancel event* (asks first) | `GET /events`, `POST /events`, `PUT /events/{id}`, `POST .../cancellation` |
| `/admin/payments` | the subscriptions in one payment status (`?status=PENDING` by default, `OVERDUE`, `PAID`): member, plan, dates, price; each row opens its subscription; *Download CSV* | `GET /subscriptions?paymentStatus=`, `GET /subscriptions/export?paymentStatus=`, `GET /plans` (plan names) |
| `/admin/subscriptions/:subscriptionId` | the balance (price, paid, still due, status) and every payment and reversal oldest first (amount, day, method, who recorded it and when); *Record payment*, *Reverse* per payment, *Mark as overdue* | `GET` / `POST /subscriptions/{id}/payments`, `POST /payments/{id}/reversal`, `POST /subscriptions/{id}/overdue-marking` |
| `/admin/members/:memberId` | *Assign plan*: plan (with its terms and price) and first day (today in Lisbon by default) | `GET /plans`, `POST /members/{id}/subscriptions` |

- **Status in the address.** `?status=` holds the list's filter, so a reload or a shared link shows the same list; anything the client does not know is `PENDING`, the list an administrator works through. The API's default window applies (subscriptions ending up to a year before or after today) and the screen says so.
- **CSV.** *Download CSV* fetches `GET /subscriptions/export` through the authenticated client (`parseAs: 'blob'`) and hands the blob to the browser with a temporary object URL and an `<a download>` (`subscriptions-<status>.csv`); the API writes the file (RFC 4180, byte order mark, formula cells neutralised) and the client never reads or edits it. A failure shows under the button.
- **The ledger's context.** `GET /subscriptions/{id}/payments` names neither the member nor the plan, so the link that opens it passes `memberName`, `planName` and the way back (`backTo`, `backLabel`) in navigation state; `readLedgerContext` reads that state as `unknown`, takes only an app path for `backTo` (no `//`, no backslash, nothing absolute) and otherwise falls back to "Subscription" and *Back to Payments*.
- **Recording a payment** (US-21, RN-17). The amount starts at what is still due, is typed in euros and read by `parseEuros` as exact cents (as plans); a partial payment is fine and more than is due is the API's refusal, shown in the sheet in its words. The method is cash, bank transfer or MB WAY; the day is a Lisbon calendar day, today by default, never after today (the browser checks it, the API decides). *Record payment* is offered only while something is due.
- **Reversing** (RN-19). A payment is never deleted: *Reverse* asks first, says a reversal of the same amount is added and that it cannot be reversed again, and is offered only on a payment that is not a reversal and has none (`isReversible`); the API still decides (a concurrent reversal is a 409 shown in the question). A reversal is shown as "−€20.00" with a *Reversal* badge, the reversed payment with *Reversed*.
- **Overdue** (RN-18). *Mark as overdue* is offered only for a pending subscription and asks first, saying the member will not be able to book until it is paid in full.
- **Assigning a plan** (US-20, RN-16). Offered only for an active, not anonymised member (the API refuses a deactivated one). The sheet says the subscription keeps today's price and terms and is pending until paid; an overlap with what the member holds is the API's 409, shown in the sheet.
- **After a change** every subscription query (`['subscriptions']`) and every member query is read again, also after a refusal, so the list, the ledger and the member's "€paid of €price paid" agree.
- **Testing.** MSW tests per screen with a stateful fake (filter in the address, the CSV request and file name, record / reverse / overdue / assign with their outcomes and refusals, empty / 404 / 403 states), unit tests of the read models and of `readLedgerContext`, and `e2e-csp` opens the list, downloads the CSV, and opens the payment sheet and both questions under the CSP.

**Same origin.**
- In development the Vite proxy forwards `/api` to `http://localhost:8080` with `changeOrigin: false`. The API then sees
  `Host: localhost:5173`, so the request is same-origin: Spring's CORS filter is not involved, and the cookie guard accepts
  `Origin: http://localhost:5173` as the API's own origin. With `changeOrigin: true` the cookie routes would answer 403.
- The `__Secure-` cookie works on `http://localhost` because browsers treat localhost as a secure context.
- In production one reverse proxy serves `frontend/dist` and `/api` on one origin, so CORS stays off and `SameSite=Strict` holds
  (D-7b).

**PWA** (`pwa.config.ts`, vite-plugin-pwa with Workbox `generateSW`).
- **Manifest:** RegiVolley, standalone, theme `#0b3d91`, with 192 and 512 icons plus a maskable 512 (placeholders from
  `npm run icons:generate`).
- **Precache:** the built app shell only (scripts, styles, `index.html`, images, the manifest, fonts).
- **No runtime caching:** no API response, and so no personal data, is ever stored by the service worker. Its navigation
  fallback to `index.html` excludes `/api`.
- **Updates (prompt).** The forms hold unsaved input, so a new version never reloads a page by itself
  (`registerType: 'prompt'`, `skipWaiting: false`, `clientsClaim: true`). A new worker installs and waits; `startServiceWorker`
  (`src/pwa/register.ts`, from `main.tsx`) hands it to an `UpdateStore`, and `UpdatePrompt` in the shell shows "A new version is
  available — reload" with *Reload* and *Later*. *Reload* posts `SKIP_WAITING`, the worker activates and claims the pages, and
  the open pages reload; a waiting version also activates once every tab is closed. A reload costs only the in-memory access
  token, which the start-up refresh restores.
- **Tests:** `pwa.config.test.ts` pins the options and builds the app to check the generated `sw.js`: `skipWaiting` only inside
  the `SKIP_WAITING` message handler, `clientsClaim`, a single navigation route with the `/api` denylist, no API URL in the
  precache, and no inline or extra script in `index.html`. `src/pwa/updates.test.tsx` covers the store, the notice and the
  registration glue.

**CSP readiness.** The build has no inline scripts and no inlined assets (`assetsInlineLimit: 0`), and ESLint forbids
`dangerouslySetInnerHTML`.
**CSP verified against the dialogs.** `npm run e2e:csp` (`playwright.csp.config.ts`, `e2e-csp/`) serves the production build with the
exact header below (`e2e-csp/server.mjs` reads it from this document), mocks the API with `page.route` (no backend, so it can run
in CI) and drives the Book dialog, the Cancel dialog, the coaching, admin and setup dialogs and forms and the Account menu on a phone profile, failing on any
`securitypolicyviolation` or CSP console error. It found one: Radix modals lock the page scroll through `react-remove-scroll`,
which injects a `<style>` element that `style-src 'self'` blocks. The policy was not loosened (a nonce needs a server-made header
per response): `vite.config.ts` aliases `react-style-singleton` to `src/shims/react-style-singleton.ts`, which injects nothing,
and the rule for `body[data-scroll-locked]` ships in `src/index.css` (the library still sets the attribute). The check also
asserts the body really is `overflow: hidden` while a dialog is open. Inline `style` set through the DOM (Radix's popper
positioning) is not an attribute and raises nothing.

**Deployment notes** (for the container / reverse-proxy work; nothing is deployed yet):
- Serve `index.html`, `sw.js` and `manifest.webmanifest` with `Cache-Control: no-cache` so a new version is picked up. The hashed
  files under `/assets/` can be `public, max-age=31536000, immutable`. Unknown paths outside `/api` fall back to `index.html`.
- Send this header with the app (the API keeps its own stricter `default-src 'none'`):
  `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self';
  connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self';
  frame-ancestors 'none'`. Also send `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, and HSTS at the TLS
  terminator.
- Set `WEB_ORIGIN` to the app's origin; it is also the origin of the emailed links.
- Never upload Playwright traces, videos or reports as CI artifacts: they record tokens, cookies and personal data. The config
  keeps traces only on failure, locally, and the frontend job uploads nothing.

**Testing.**
- **Unit and component:** Vitest + Testing Library + MSW, with `onUnhandledFrame: 'error'` so a request without a handler fails the
  test. Tests check behaviour through roles, labels and the requests on the wire, never class names, and use `// Arrange` /
  `// Act` / `// Assert`.
- **Session tests:** start-up refresh, login, the single-flight refresh, one retry and sign-out after a refused retry, the
  sign-out epoch, logout and logout-all failures, the bearer boundary, `redirect: 'error'`, and the Web Lock (mocked).
- **App tests:** the guards and the return path, login errors and its links, navigation by auth state, sign-out and its failures,
  the query cache across users, the account-link routes and the 404 page.
- **Screen tests** (next to each screen): the happy path, client checks, the API's 400 / 422 field errors on the controls, 409,
  429 with `Retry-After`, 5xx, the uniform confirmations, the token only in the POST body and scrubbed before render, the
  `PublicOnly` redirects, and focus on the error summary and the confirmation heading.
- **E2E:** Playwright (`e2e/journey.spec.ts`, Chromium) drives the real UI against the real backend and Mailpit: register an
  association through the form, read the activation mail, open the link (the fragment leaves the address bar at once), set the
  password, see the link refused the second time, sign in, reload (refresh cookie through the proxy), sign out; a visitor opens
  the public page and sends a join request; a member requests a reset link from the sign-in page, resets the password from the
  mail and signs in with it; a member on a phone books a session in two taps, cancels it, and checks My plan and History (the
  sessions are inserted with SQL, see the README: they have no HTTP route); a coach (activated from the emailed link) finds a session
  that started an hour ago, marks one attended and one no-show and sees the counts change, raises the seats of a full session and
  sees the waitlisted member move up (and a number below the confirmed refused on the field), cancels a session ahead with a
  required reason, and a player sees no *Coaching*; an administrator (made by `seedAdmin`, so the founder's limited sign-ins are not spent
  again) approves the visitor's pending join request, finds the new member by searching, changes their level, grants and revokes COACH,
  resends the activation link (a second, different link in Mailpit) and deactivates them. Another administrator journey sets the association up: a level (added, moved, renamed), venues, a group with two slots and a coach (overlapping slots refused by the API and shown), a pack plan whose price is then lowered, the delete refusal of a venue that a group uses, the deletion of a spare venue and the archiving of the group. It runs locally only for now; registration is limited to 3 an hour per address, and the journey
  registers once.
- **CI:** the `frontend` job runs `npm ci --ignore-scripts`, `npm audit --omit=dev --audit-level=high`, `api:check`, lint, format
  check, typecheck, unit tests and build. The `sast` job adds Semgrep's `p/typescript` and `p/react` rule sets.

**Dependencies.**
- **Node:** 24 LTS (`.nvmrc`, `engines >= 24.11`, `@types/node` 24); newer Node versions work too.
- **Versions:** exact versions and a committed `package-lock.json`.
- **`.npmrc`:** `save-exact`, `engine-strict`, `ignore-scripts=true` (no dependency runs install scripts) and
  `min-release-age=7` (npm resolves no version younger than a week).
- **Dependabot:** proposes npm updates weekly after a 7-day cooldown, grouping minor and patch bumps into one PR.
- **TypeScript:** stays on 5.9 until typescript-eslint and openapi-typescript support 6+ / 7.
- **shadcn:** the CLI is not a dependency, because its own dependency tree carries audit findings. Its one stylesheet is vendored,
  and components are added with `npx shadcn@4.21.1 add <name>`.
