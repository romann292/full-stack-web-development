# FixFlow - Campus Maintenance and Service Dispatch System

**Course:** CS-301 Full Stack Web Development (Fall 2026)  
**Assignment:** Assignment-2  
**Student Name:** Roman Fatima  
**Student Roll Number:** 241878  
**Node.js Version:** v20 or newer (tested on v20.18.0 and v25.2.1)  
**Tested NestJS Version:** 10.4.22 (`@nestjs/core`; package.json range `^10.4.15`)  

---

## 1. Project Overview

**FixFlow** is an enterprise-grade backend RESTful API developed using **NestJS** and **TypeScript** for university campus facility operations. It models the entire lifecycle of physical infrastructure maintenance requests:

```
[REQUESTER]                 [DISPATCHER]                 [TECHNICIAN]                 [REQUESTER]
   Create  ───► OPEN  ────────► ASSIGN  ──────► IN_PROGRESS ─────► RESOLVE ─────► CLOSE ────► FEEDBACK
                 │                                                   │
                 └──► CANCEL                                         └──► REOPEN (Clears tech)
```

The system enforces:
- **Role-Based Access Control (RBAC):** `REQUESTER`, `TECHNICIAN`, `DISPATCHER`.
- **Strict Single-Process Concurrency & Capacity Invariants:**
  - Maximum **5 active requests** per requester.
  - Maximum **3 concurrent active repairs** (`ASSIGNED` or `IN_PROGRESS`) per technician.
  - Requesters can only cancel/edit when `OPEN`.
  - Technicians can only be assigned requests matching their registered specialty categories.
- **Full State Audit Trail:** Chronological immutable history recording transitions, actors, timestamps, and notes.
- **Custom Dependency Injection Token (`FIXFLOW_STORE`):** Decoupled storage implementation supporting seamless mock substitution in test suites without altering business services.
- **Global Lifecycle Pipeline:** Correlation `X-Request-Id` tracing, request duration logging, and standardized `{ success: true, data, requestId }` response formatting.

---

## 2. Installation & Quick Start

### Prerequisites
- Node.js `v20` or newer (install the current LTS from https://nodejs.org; npm is included)
- No C++ build tools are needed: all dependencies are pure JavaScript (passwords are hashed with `bcryptjs`).

### Setup Instructions

1. **Extract the project** and open a terminal inside the project folder.

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Start Application:**
   ```bash
   npm run start:dev
   ```
   Open `http://localhost:3000` in a browser (it redirects to the API root `http://localhost:3000/api`).
   On Windows you can instead double-click `run_server.bat`, which installs, builds and starts the server.

4. **Execute Automated Acceptance Test Suite:**
   ```bash
   npm test
   ```

### Configuration (.env)
| Variable | Meaning | Example value |
| :--- | :--- | :--- |
| `PORT` | HTTP port | `3000` |
| `JWT_SECRET` | Secret used to sign access tokens | `replace-with-a-long-random-secret` |
| `JWT_EXPIRATION` | Access token lifetime | `3600s` |

Copy `.env.example` to `.env` and set a real `JWT_SECRET` (Windows: `copy .env.example .env`).
If no `.env` exists the app falls back to the placeholder values in `.env.example`, which is fine for the local demo only.
The secret is read only from configuration (no secret is hard-coded in the source).

### Demonstration Data & storage-reset behavior
- Storage is **in-memory**. Every time the server starts it loads the demo data below (`src/seed-data.ts`), so IDs are always the same.
- **Restarting the server resets all data** back to this seed (anything created through the API is lost). Restart before re-running the Postman collection.
- `npm run seed` runs the same seeding routine on its own and prints a summary plus the login accounts.

---

## 3. Demonstration Accounts & Seeded Data

All demonstration accounts use the default password: **`Password123`**

| Role | Name | Email | Permissions & Categories |
| :--- | :--- | :--- | :--- |
| **DISPATCHER** | Facilities Dispatcher Admin | `dispatcher@fixflow.edu` | System-wide view, category management, assigning technicians, operational analytics. |
| **TECHNICIAN 1** | Ali Khan | `tech.ali@fixflow.edu` | Electrical (ID: 1), IT Support (ID: 3) |
| **TECHNICIAN 2** | Hamza Tariq | `tech.hamza@fixflow.edu` | Plumbing (ID: 2), Furniture (ID: 4) |
| **TECHNICIAN 3** | Usman Farooq | `tech.usman@fixflow.edu` | IT Support (ID: 3), Electrical (ID: 1) |
| **REQUESTER 1** | Dr. Sarah Ahmed | `sarah.ahmed@fixflow.edu` | Faculty member submitting classroom complaints. |
| **REQUESTER 2** | Bilal Hassan | `bilal.hassan@fixflow.edu` | Student submitting lab maintenance reports. |

### Seeded Categories
1. **Electrical** (ID: 1) - Lighting, breakers, power sockets, cabling.
2. **Plumbing** (ID: 2) - Pipeline leaks, washroom taps, drainage.
3. **IT Support** (ID: 3) - Network routers, projectors, workstations.
4. **Furniture** (ID: 4) - Student desks, chairs, lecture podiums.

### Seeded Requests (one per lifecycle state)
| ID | Title | Requester | Technician | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Ceiling Fan Making Noise in Lab 3 | Sarah Ahmed | - | `OPEN` |
| 2 | Projector HDMI port flickering in Hall A | Sarah Ahmed | Ali Khan | `ASSIGNED` |
| 3 | Water tap leaking heavily in 2nd Floor Washroom | Bilal Hassan | Hamza Tariq | `IN_PROGRESS` |
| 4 | Wi-Fi Access Point offline in Faculty Lounge | Sarah Ahmed | Usman Farooq | `RESOLVED` |
| 5 | Broken chair armrest in Room 204 | Bilal Hassan | Hamza Tariq | `CLOSED` (feedback: 5 stars) |

---

## 4. API Endpoints Specification

All routes are prefixed with `/api`.

### 4.0 Service Info (public)
* `GET /api` — API name and running status (`http://localhost:3000/` redirects here).
* `GET /api/health` — Health check, returns `{ status: "ok" }`.

### 4.1 Authentication & Accounts (`/api/auth`)
* `POST /api/auth/register` — Public registration (Always creates a `REQUESTER`). Rejects role injection and duplicate normalized emails.
* `POST /api/auth/login` — Issues signed JWT access token with user details.

### 4.2 Categories (`/api/categories`)
* `GET /api/categories` — Authenticated users list active categories.
* `POST /api/categories` — Dispatcher creates new category.
* `PATCH /api/categories/:id` — Dispatcher updates name, description, or deactivates (`active: false`).

### 4.3 Service Requests (`/api/requests`)
* `POST /api/requests` — Requester creates request (`OPEN`). Validates 5 active limit.
* `GET /api/requests` — List requests with query parameters: `search`, `categoryId`, `status`, `priority`, `page`, `limit`. Scoped automatically by caller role.
* `GET /api/requests/:id` — Details view with complete status history and technician assignment.
* `PATCH /api/requests/:id` — Edit title, description, or location of own `OPEN` request.
* `POST /api/requests/:id/cancel` — Cancel own `OPEN` request.
* `POST /api/requests/:id/assign` — Dispatcher assigns eligible technician (`ASSIGNED`). Checks technician capacity (max 3) and category suitability.
* `POST /api/requests/:id/start` — Assigned technician starts repair (`IN_PROGRESS`).
* `POST /api/requests/:id/resolve` — Assigned technician completes work with resolution note (`RESOLVED`).
* `POST /api/requests/:id/close` — Requester confirms completion (`CLOSED`).
* `POST /api/requests/:id/reopen` — Requester reopens `RESOLVED` request with reason (`OPEN`, assignment cleared).
* `POST /api/requests/:id/feedback` — Requester submits rating (1–5) and comment on `CLOSED` request.

### 4.4 Dashboard & Operational Reports (`/api/dashboard`)
* `GET /api/dashboard` — Role-customized analytics:
  * **Requester:** Request counts grouped by status.
  * **Technician:** Current workload, counts by status, average feedback rating.
  * **Dispatcher:** System-wide counts by status and category, technician workloads, and technician average rating.

---

## 5. Sample Payloads

All responses are wrapped as `{ "success": true, "data": ..., "requestId": "<uuid>" }`; errors return
`{ "statusCode", "message", "requestId", "timestamp" }`. Send `Authorization: Bearer <accessToken>` on every route except register/login.

| Endpoint | Body | Result |
| :--- | :--- | :--- |
| `POST /api/auth/register` | `{ "fullName": "Ayesha Khan", "email": "ayesha.khan@campus.edu", "password": "Password123" }` | 201, user (role REQUESTER, no password hash) |
| `POST /api/auth/login` | `{ "email": "sarah.ahmed@fixflow.edu", "password": "Password123" }` | 200, `{ accessToken, user }` |
| `POST /api/categories` | `{ "name": "HVAC", "description": "Air conditioning units", "active": true }` | 201, category |
| `PATCH /api/categories/5` | `{ "active": false }` | 200, deactivated category |
| `POST /api/requests` | `{ "title": "Projector fan making loud noise", "description": "The projector fan in Seminar Room 3 makes a loud grinding noise.", "categoryId": 3, "building": "CS Block", "room": "Seminar-3", "priority": "HIGH" }` | 201, request with status OPEN |
| `GET /api/requests?search=projector&categoryId=3&status=OPEN&priority=HIGH&page=1&limit=10` | - | 200, `{ items, total, page, limit, totalPages }` |
| `PATCH /api/requests/6` | `{ "room": "Seminar-4", "priority": "MEDIUM" }` | 200 (owner, OPEN only) |
| `POST /api/requests/6/assign` | `{ "technicianId": 2 }` | 200, status ASSIGNED |
| `POST /api/requests/6/start` | - | 200, status IN_PROGRESS |
| `POST /api/requests/6/resolve` | `{ "resolutionNote": "Replaced the worn fan bearing and cleaned the filters." }` | 200, status RESOLVED |
| `POST /api/requests/6/close` | - | 200, status CLOSED |
| `POST /api/requests/4/reopen` | `{ "reason": "The access point went offline again." }` | 200, status OPEN, technician cleared |
| `POST /api/requests/6/feedback` | `{ "rating": 5, "comment": "Fast and tidy repair." }` | 201, feedback |

**Status codes:** 201 created, 200 reads/actions, 400 invalid input, 401 authentication failed, 403 forbidden (wrong role or not
your record), 404 missing record, 409 duplicate / capacity limit / invalid status transition.

---

## 6. Storage Architecture & Injected Provider Replacement

Storage access is abstracted behind the **`FIXFLOW_STORE`** custom token and the typed `IFixFlowStorage` contract
(`src/storage/storage.interface.ts`). `StorageModule` registers `InMemoryStorageService` under the token and exports it;
services receive it through constructor injection (`@Inject(FIXFLOW_STORE)`).

**Provider replacement:** `test/storage-replacement.spec.ts` rebinds the token to `FakeAlternativeStorageService`
(`test/fake-storage.service.ts`) with `.overrideProvider(FIXFLOW_STORE).useClass(FakeAlternativeStorageService)`.
Registering and creating a request through the HTTP API then uses the fake store, without editing any business service.

**Concurrency:** `RequestsService` runs every check-and-update operation inside a single-process mutex (`withLock`), so
capacity limits and status transitions cannot be bypassed by simultaneous requests, and failed operations change nothing.
Details: [`docs/ARCHITECTURE_AND_LIFECYCLE.md`](docs/ARCHITECTURE_AND_LIFECYCLE.md).

---

## 7. Request Lifecycle & Execution Flow

The protected route **`PATCH /api/requests/:id`** is instrumented: each stage writes a numbered `[Lifecycle]` log line
tagged with the request ID.

```
1. RequestLoggingMiddleware   request ID generated, X-Request-Id header set            (all routes)
2. JwtAuthGuard               token verified, user attached                            (controller-scoped)
3. RolesGuard                 @Roles(REQUESTER) checked                                (controller-scoped)
4. Interceptors (entry)       ResponseTransformInterceptor + LifecycleTraceInterceptor (global + method)
5. Pipes                      ValidationPipe (global), LifecycleTracePipe (method), ParseIntPipe (param)
6. Controller -> Service      RequestsController.update -> RequestsService.update (ownership + OPEN check)
7. Interceptors (return)      result wrapped as { success, data, requestId } / error passed on unwrapped
8. AllExceptionsFilter        error response (only on failure)                         (global)
9. Middleware 'finish'        final log: method, path, status, duration (also for failures)
```

- **Success (200):** 1, 2, 3, 4, 5, 5, 6a, 6b, 7, 9.
- **Authentication failure (401):** 1, 2, 8, 9. RolesGuard, interceptors, pipes and the controller are skipped.
- **Validation failure (400):** 1, 2, 3, 4, 5 (param), 7 (error), 8, 9. The controller and service are skipped.

Real logs: `evidence/lifecycle-logs.txt`. Explanation: `docs/ARCHITECTURE_AND_LIFECYCLE.md`.

---

## 8. Testing & Evidence

| Command / file | What it shows |
| :--- | :--- |
| `npm test` | All automated tests (3 suites, 49 tests) |
| `npm run test:acceptance` | Only the original acceptance suite |
| `test/required-scenarios.spec.ts` | One `describe` block per required acceptance scenario of the brief (1-11) |
| `test/storage-replacement.spec.ts` | `FIXFLOW_STORE` replaced by a fake implementation |
| `FixFlow.postman_collection.json` + `FixFlow.postman_environment.json` | 84 requests, successful and rejected, each with status-code and response checks (`pm.test`). Run the whole collection with the Postman Collection Runner after a fresh server start. |
| `evidence/test-output.txt` | Output of `npm test -- --verbose` |
| `evidence/postman-run.txt` | Result of running the full Postman collection |
| `evidence/lifecycle-logs.txt` | Lifecycle logs for success / 401 / 400 |
| `evidence/screenshots/01-...png` to `11-...png` | One labeled screenshot per required acceptance scenario (1-11), made from the real test and Postman runs above |
| `docs/ARCHITECTURE_AND_LIFECYCLE.md` | Architecture, provider replacement, concurrency strategy and lifecycle (2 pages) |

---

## 9. Known Limitations

- Data is in-memory only: it is lost (reset to the seed) when the server restarts.
- The concurrency lock works for a single Node.js process; several processes would need a database with transactions.
- No refresh tokens or logout/token revocation (optional extensions in the brief). An access token stays valid until it expires.
- Reassigning an already ASSIGNED request is not supported (outside the required scope).
- Request search matches titles only.

---

## 10. Acknowledgement of External Code, Tools and AI Assistance

- Built with NestJS, class-validator/class-transformer, Passport JWT and bcryptjs (see `package.json`).
- AI assistance (Claude by Anthropic) was used to debug the project and to add or improve: the root URL redirect and
  `/api/health`, a portable `run_server.bat`, shared seed data, the switch from `bcrypt` to `bcryptjs`, stricter
  numeric validation, the reopen-limit rule, lifecycle instrumentation, the expanded test suites and Postman checks,
  and this documentation.

---

## 11. Submission Checklist

- [x] TypeScript source (`src`), tests (`test`), `package.json`, `package-lock.json`, tsconfig files, `nest-cli.json`, `.env.example` with placeholders.
- [x] Modules: `AuthModule`, `UsersModule`, `CategoriesModule`, `RequestsModule`, `ReportsModule`, `StorageModule`.
- [x] Seed command (`npm run seed`): 2 requesters, 3 technicians, 1 dispatcher, 4 categories, 5 representative requests.
- [x] Postman collection and environment with variables for base URL and tokens; no real credentials or tokens.
- [x] Evidence: test output, Postman run, lifecycle logs, architecture/lifecycle explanation.
- [x] Excludes `node_modules`, `dist` and `.env`. Single ZIP named with the roll number: `241878.zip`.
