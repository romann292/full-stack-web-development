# FixFlow - Architecture & Request Lifecycle (241878)

## 1. Modules and dependency injection
| Module | Contents | Role |
| :--- | :--- | :--- |
| `StorageModule` (global) | `FIXFLOW_STORE` -> `InMemoryStorageService` | Only place that knows how data is stored; exports the token. |
| `UsersModule` | `UsersService` | User lookups/creation through the store; exported to `AuthModule`. |
| `AuthModule` | `AuthController`, `AuthService`, `JwtStrategy`, `JwtModule` | Register/login, bcrypt hashing, JWT signing with secret and expiry from `ConfigService`. |
| `CategoriesModule` | `CategoriesController`, `CategoriesService` | Category CRUD and deactivation rules. |
| `RequestsModule` | `RequestsController`, `RequestsService` | Request workflow, ownership, capacity and transition rules, audit history. |
| `ReportsModule` | `ReportsController`, `ReportsService` | Role-specific dashboards and technician ratings. |

Controllers only map HTTP to service calls; every business rule (ownership, limits, transitions) is in a service.
Everything is created by Nest's injector through constructors; nothing is instantiated with `new` except the
global pipe/interceptor/filter objects registered in `src/app.setup.ts`.

## 2. Custom injection token and provider replacement
`FIXFLOW_STORE` (`src/storage/storage.constants.ts`) is bound to the typed contract `IFixFlowStorage`
(`src/storage/storage.interface.ts`). `StorageModule` registers `{ provide: FIXFLOW_STORE, useClass: InMemoryStorageService }`
and exports it; services receive it with `@Inject(FIXFLOW_STORE) private readonly storage: IFixFlowStorage`.

**Replacement demo** (`test/storage-replacement.spec.ts`): the test module uses
`.overrideProvider(FIXFLOW_STORE).useClass(FakeAlternativeStorageService)`. Registering a user and creating a request
through the real HTTP API then goes through the unchanged `AuthService`/`RequestsService` into the fake store, which
records `['createUser:fake@campus.edu', 'createRequest:...']` and marks created requests with
`storageProvider: 'FakeAlternativeStorageService'`. No business-service file is edited.

## 3. Concurrency strategy
The demo runs in one Node.js process, so the risk is two requests interleaving at an `await` between a check
(for example "technician has fewer than 3 jobs") and the update. `RequestsService.withLock()` is a promise-chain
mutex: every check-and-update operation (create, edit, cancel, assign, start, resolve, close, reopen, feedback)
runs inside it, so the check, the write and the history entry happen as one indivisible step.
- All validation and rule checks happen **before** any write, so a failed action changes nothing and adds no history.
- The store returns copies, so callers cannot change stored records outside the lock.
- Request-specific data (user, filters, request ID) is never kept in singleton fields: the user comes from the JWT,
  and the request ID travels in an `AsyncLocalStorage` context started by the middleware.
- Evidence: `test/required-scenarios.spec.ts` scenario 11 fires competing creations, assignments and starts with
  `Promise.all`; exactly one succeeds near each limit and the others get 409 with no history entries.

A database version would replace the mutex with transactions or conditional updates.

## 4. Request lifecycle (instrumented route: `PATCH /api/requests/:id`)
| Stage | Component | Binding scope |
| :--- | :--- | :--- |
| 1 / 9 | `RequestLoggingMiddleware`: generates request ID, sets `X-Request-Id`; logs on `finish` | Module middleware, all routes |
| 2 | `JwtAuthGuard` (authentication) | Controller (`@UseGuards` on `RequestsController`) |
| 3 | `RolesGuard` (`@Roles(REQUESTER)`) | Controller |
| 4 / 7 | `ResponseTransformInterceptor` + `LifecycleTraceInterceptor` | Global + method |
| 5 | `StrictValidationPipe` (global), `LifecycleTracePipe` (method), `ParseIntPipe` (param) | Global, method, param |
| 6a / 6b | `RequestsController.update` -> `RequestsService.update` (ownership + OPEN check in the lock) | - |
| 8 | `AllExceptionsFilter` (error responses) | Global |

Observed order (full logs in `evidence/lifecycle-logs.txt`, asserted by tests in scenario 10):
- **Success (200):** 1 -> 2 -> 3 -> 4 -> 5 (param) -> 5 (body) -> 6a -> 6b -> 7 (return, wrapped) -> 9.
- **Authentication failure (401):** 1 -> 2 (rejected) -> 8 -> 9. RolesGuard, interceptors, pipes, controller and
  service are **skipped**; the response is a standard error, never wrapped as success.
- **Validation failure (400, title too short):** 1 -> 2 -> 3 -> 4 -> 5 (param only) -> 7 (error path) -> 8 -> 9.
  The ValidationPipe rejects the body, so the controller and service never run and nothing is saved.

Guards run **before** pipes, so no guard relies on transformed DTOs: ownership is checked in the service after
validation. The final `HTTP` log line comes from the middleware's `finish` event, so it is written for every response,
including failures that never reach an interceptor (401 from a guard). Passwords, tokens and authorization headers
are never logged.
