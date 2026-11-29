# FixFlow - Campus Maintenance and Service Dispatch System

**Course:** CS-301 Full Stack Web Development (Fall 2026)  
**Assignment:** Assignment-2  
**Student Roll Number:** 241878  
**Node.js Version:** v20 or newer (tested on v20.18.0 and v25.2.1)  
**Tested NestJS Version:** 10.4.15  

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

### Environment (optional)
The app runs without a `.env` file: it falls back to `.env.example` (`PORT=3000`, `JWT_SECRET`, `JWT_EXPIRATION`).
To change these values, copy `.env.example` to `.env` and edit it.

### Demonstration Data
Storage is in-memory, so the server loads the demo data below **automatically every time it starts**.
`npm run seed` runs the same seeding routine on its own and prints a summary and the login accounts.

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

## 5. Storage Architecture & Injected Provider Replacement

Storage access is strictly abstracted behind the **`FIXFLOW_STORE`** custom token and defined by the `IFixFlowStorage` TypeScript contract:

```typescript
export const FIXFLOW_STORE = 'FIXFLOW_STORE';

export interface IFixFlowStorage {
  createUser(...): Promise<User>;
  findUserById(...): Promise<User | null>;
  findUserByEmail(...): Promise<User | null>;
  createCategory(...): Promise<Category>;
  updateCategory(...): Promise<Category | null>;
  createRequest(...): Promise<ServiceRequest>;
  updateRequest(...): Promise<ServiceRequest | null>;
  addStatusHistory(...): Promise<StatusHistory>;
  createFeedback(...): Promise<Feedback>;
  clear(): Promise<void>;
  // ...
}
```

### Demonstrating Provider Replacement
The project includes a secondary storage implementation in `test/fake-storage.service.ts` (`FakeAlternativeStorageService`). In `test/acceptance.scenario.spec.ts` (Scenario 6), the storage provider is swapped during testing without modifying a single line of business service code:

```typescript
const customModule = await Test.createTestingModule({
  imports: [AppModule],
})
  .overrideProvider(FIXFLOW_STORE)
  .useClass(FakeAlternativeStorageService)
  .compile();
```

---

## 6. Request Lifecycle & Execution Flow

Every request executes across the NestJS lifecycle components in this order:

```
[Incoming Request]
       │
       ▼
1. RequestLoggingMiddleware  ──► Generates X-Request-Id, attaches to request & response headers
       │
       ▼
2. JwtAuthGuard              ──► Verifies Bearer JWT token, validates user existence
       │
       ▼
3. RolesGuard                ──► Compares user.role against route @Roles() metadata
       │
       ▼
4. ResponseInterceptor       ──► Interceptor Pre-handler (records start)
       │
       ▼
5. ValidationPipe / Pipes    ──► Validates DTOs (whitelist, forbidNonWhitelisted, ParseIntPipe)
       │
       ▼
6. Controller & Service      ──► Executes business rules with Concurrency Mutex Lock
       │
       ▼
7. ResponseInterceptor       ──► Formats payload as { success: true, data, requestId }
       │
       ▼
8. Response Finish Event     ──► Logs [requestId] METHOD /path STATUS - durationMs
```

### Lifecycle Failure Execution:
- **Authentication Failure (401):** Execution stops at **JwtAuthGuard**. Controller, validation pipes, and interceptors are **skipped**. The `AllExceptionsFilter` formats clean error JSON, and the middleware logs the 401 response code.
- **Validation Failure (400):** Execution passes Guards, enters **ValidationPipe**, fails schema checks, and is rejected before reaching the Controller.
- **Cross-Record Forbidden (403):** Service validates ownership before revealing sensitive state information.

---

## 7. Submission Checklist Verification

- [x] All 6 graded sections implemented matching exact point criteria.
- [x] Clean architecture with `AuthModule`, `UsersModule`, `CategoriesModule`, `RequestsModule`, `ReportsModule`, and `StorageModule`.
- [x] Postman Collection (`FixFlow.postman_collection.json`) and Environment (`FixFlow.postman_environment.json`).
- [x] 100% passing automated acceptance test suite (`npm test`).
- [x] Seed command (`npm run seed`) with required seed quotas.
- [x] Single ZIP named with Roll Number: `241878.zip`.

