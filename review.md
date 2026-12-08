# MediSlot – Technical Review and Viva Guide

Everything below describes the code that actually exists in this repository.

---

## 1. Project Overview

**What it does:** MediSlot is a clinic appointment booking web app. Patients register, log in, book an appointment with a doctor for a date and time slot, and see/cancel their own bookings. Doctors log in to a separate (lazy-loaded) panel.

**Problems it solves (from the paper):**
- Two patients getting the same doctor and slot → server rejects the second booking with **409**.
- Patients can't see their bookings → **My Appointments** page.
- Slow doctor list in the morning rush → **node-cache** (60 s) on `GET /doctors`.
- Slow API from side work → reminder runs in the background through an **EventEmitter**.

**Main features:** JWT login with bcrypt hashing, role-based routes, protected React routes, derived live fee, combined client-side filters, cancel without re-fetch, forward-only status flow, caching with `X-Cache`, async reminder.

**Technologies:** React 19 + Vite, react-router-dom, native `fetch`; Node.js, Express 5, MongoDB, Mongoose 9, `jsonwebtoken`, `bcrypt`, `node-cache`, `dotenv`, `cors`, Node `events`.

---

## 2. Requirement Analysis

| # | Requirement | Status | Files |
|---|---|---|---|
| **Task 1** | | | |
| 1.1 | Vite React app, pages in `/pages`, components in `/components` | Implemented | `frontend/src/pages/*`, `frontend/src/components/*` |
| 1.2 | `AppointmentCard` props: appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel; all shown; date `DD/MM/YYYY` | Implemented | `components/AppointmentCard.jsx` (`formatDate`) |
| 1.3 | Status coloured pill using a colour-map object | Implemented | `AppointmentCard.jsx` (`STATUS_COLORS`) |
| 1.4 | "VIDEO" tag only for video | Implemented | `AppointmentCard.jsx` |
| 1.5 | "Cancel" button only when `booked`, calls `onCancel(appointmentNo)` | Implemented | `AppointmentCard.jsx` |
| 1.6 | Routes `/`, `/book`, `/my-appointments`, `/doctor`; NavBar with `Link` | Implemented (plus an extra `/admin` notice route, see §9) | `App.jsx`, `NavBar.jsx` |
| 1.7 | `AuthContext` `{user, token, role}` + `login()`/`logout()` | Implemented | `context/AuthContext.jsx` |
| 1.8 | `ProtectedRoute` redirects no-token users to `/` | Implemented | `components/ProtectedRoute.jsx` |
| 1.9 | Book form with controlled inputs; live "Payable fee: ₹___" derived during render | Implemented | `pages/BookAppointmentPage.jsx` |
| 1.10 | Card never calls the API | Implemented | `AppointmentCard.jsx` only calls `onCancel` |
| **Task 2** | | | |
| 2.1 | Base URL from `VITE_API_URL` | Implemented | `services/api.js`, `frontend/.env.example` |
| 2.2 | `GET /appointments/my` in `useEffect` with Bearer token; states `appointments`, `loading`, `error` | Implemented | `pages/MyAppointmentsPage.jsx` |
| 2.3 | Loading indicator, error text "Unable to load your appointments. Please try again.", cards from API data | Implemented | `MyAppointmentsPage.jsx` |
| 2.4 | 401 → `logout()` + redirect `/` | Implemented | `MyAppointmentsPage.jsx` (`handleUnauthorized`) |
| 2.5 | Two combined client-side filters, no new request | Implemented | `MyAppointmentsPage.jsx` (`visibleAppointments`) |
| 2.6 | `onCancel` → PATCH cancel, update state from response | Implemented | `MyAppointmentsPage.jsx` (`handleCancel`) |
| 2.7 | Book form → POST, show `appointmentNo` or server error | Implemented | `BookAppointmentPage.jsx` (`handleSubmit`) |
| 2.8 | `DoctorPanel` via `React.lazy` + `Suspense`, fallback "Loading doctor tools…"; non-doctor redirected to `/my-appointments` (the paper only needs a heading and placeholder; the panel goes further, see 3.10) | Implemented | `App.jsx`, `ProtectedRoute.jsx` (`role` prop) |
| 2.9 | Bundle size before/after (README), separate chunk | Implemented | `README.md` §6, `docs/*.txt` |
| 2.10 | Screenshots of build output and Slow 3G network tab | **Not done by me** – you must take them (see §12) | – |
| **Task 3** | | | |
| 3.1 | 8 endpoints at `/api/v1` | Implemented (plus one extra, `GET /appointments`, see 3.10) | `backend/routes/*` |
| 3.2 | `requestLogger` (global, `res.on('finish')`) | Implemented | `middleware/requestLogger.js` |
| 3.3 | `authGuard` (401 if missing/invalid/expired; `req.user={id,role}`) | Implemented | `middleware/authGuard.js` |
| 3.4 | `authorize(...roles)` → 403 | Implemented | `middleware/authorize.js` |
| 3.5 | `validateAppointment` → 400 before DB | Implemented | `middleware/validateAppointment.js` |
| 3.6 | 404 handler + global error handler registered last, no stack trace | Implemented | `middleware/notFound.js`, `errorHandler.js`, `server.js` |
| 3.10 | Extra (not in paper): doctors can list all appointments and move each to the next status from the Doctor Panel | Implemented | `appointmentController.listAllAppointments`, `pages/DoctorPanel.jsx` |
| 3.7 | Password hash never returned | Implemented | `select:false` + explicit response objects in `authController.js` |
| 3.8 | Richardson level in README | Implemented | `README.md` §5 |
| 3.9 | Register ignores client role | Implemented | `authController.register` |
| **Task 4** | | | |
| 4.1 | Mongoose connection from `MONGO_URI` | Implemented | `config/db.js` |
| 4.2 | Three schemas with required rules, `timestamps: true` | Implemented | `models/*.js` |
| 4.3 | Two compound indexes on Appointment | Implemented | `models/Appointment.js` |
| 4.4 | Seed ≥3 doctors, one unavailable | Implemented | `seed.js` (4 doctors) |
| 4.5 | POST rules: 400 doctor missing/unavailable, 409 clash, server-side fee, unique appointmentNo, 201 | Implemented | `appointmentController.bookAppointment` |
| 4.6 | Cancel only when `booked`; cancelled slot re-bookable | Implemented | `cancelAppointment`; clash check ignores `cancelled` |
| 4.7 | Status forward-only; backward/skipped → 400 | Implemented | `updateStatus` |
| 4.8 | `/my`: filter by `req.user.id`, newest first, populate | Implemented | `myAppointments` |
| 4.9 | DB errors → ValidationError 400 / 11000 409 / CastError 400 | Implemented | `middleware/errorHandler.js` |
| 4.10 | Date stored at midnight UTC | Implemented | `toUtcMidnight` in controller |
| **Task 5** | | | |
| 5.1 | node-cache 60 s TTL, `X-Cache` MISS/HIT, invalidate on PATCH | Implemented | `utils/cache.js`, `doctorController.js` |
| 5.2 | 3 MISS / 3 HIT times + average + sentence | Implemented with `curl`; **re-record in Postman** | `README.md` §7 |
| 5.3 | `events/appointmentEvents.js` shared EventEmitter subclass | Implemented | `events/appointmentEvents.js` |
| 5.4 | Emit `appointment-booked` after save | Implemented | `bookAppointment` |
| 5.5 | `listeners/reminderListener.js` 2 s, start/done logs, errors caught | Implemented | `listeners/reminderListener.js` |
| 5.6 | 201 sent without waiting; log evidence | Implemented | `README.md` §8 |
| 5.7 | Scaling analysis 3–5 lines | Implemented | `README.md` §9 |
| **Submission** | | | |
| S.1 | `.env.example`, `.env` ignored | Implemented | `backend/.env.example`, `.gitignore` |
| S.2 | PDF report with 7 screenshots | **Not done – manual** | – |
| S.3 | Public repo named `itue301-exam-[roll]-[batch]` | **Not done – manual** | – |

---

## 3. Architecture Overview

```mermaid
flowchart LR
    U[User] --> R[React pages]
    R --> A[services/api.js<br/>fetch + Bearer token]
    A --> E[Express /api/v1]
    E --> L[requestLogger]
    L --> RT[Route]
    RT --> G[authGuard / authorize / validateAppointment]
    G --> C[Controller]
    C --> M[Mongoose model]
    M --> D[(MongoDB)]
    C -. emit .-> EV[appointmentEvents]
    EV --> RL[reminderListener<br/>2 s background]
    C -. get/set/del .-> NC[node-cache]
    C --> J[JSON response]
    J --> R
```

The browser never talks to MongoDB. React sends HTTP JSON requests; Express checks the token and role, a controller does the work through Mongoose, and the JSON answer updates React state, which re-renders the page.

---

## 4. Folder Structure

```
AWDF-Exam/
├── README.md               run steps, tables, analyses (exam deliverable)
├── review.md               this file
├── docs/                   raw `npm run build` output before/after lazy loading
├── backend/
│   ├── server.js           creates app, registers middleware/routes in order, connects DB, listens
│   ├── seed.js             wipes and seeds doctors, users (doctor/admin/patient)
│   ├── .env.example        MONGO_URI, JWT_SECRET, PORT
│   ├── config/db.js        mongoose.connect(MONGO_URI)
│   ├── models/             User.js, Doctor.js, Appointment.js (schemas + validation + indexes)
│   ├── routes/             authRoutes.js, doctorRoutes.js, appointmentRoutes.js (URL → middleware → controller)
│   ├── controllers/        authController.js, doctorController.js, appointmentController.js (business logic)
│   ├── middleware/         requestLogger, authGuard, authorize, validateAppointment, notFound, errorHandler
│   ├── events/appointmentEvents.js     shared EventEmitter instance
│   ├── listeners/reminderListener.js   fake SMS (2 s) on 'appointment-booked'
│   └── utils/              constants.js (slots/statuses), calculateFee.js, cache.js (node-cache)
└── frontend/
    ├── .env.example        VITE_API_URL
    └── src/
        ├── main.jsx        BrowserRouter + AuthProvider around <App/>
        ├── App.jsx         route table, lazy DoctorPanel
        ├── context/AuthContext.jsx
        ├── services/api.js fetch helper
        ├── components/     NavBar, ProtectedRoute, AppointmentCard
        ├── pages/          LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel, AdminNotice
        ├── utils/homePath.js   homePathFor(role): patient→/my-appointments, doctor→/doctor, admin→/admin
        └── styles/index.css
```

---

## 5. Component Connection Flow

```mermaid
flowchart TD
    main[main.jsx] --> BR[BrowserRouter]
    BR --> AP[AuthProvider]
    AP --> App[App.jsx]
    App --> NB[NavBar]
    App --> LP[LoginPage]
    App --> PR1[ProtectedRoute] --> BP[BookAppointmentPage]
    App --> PR2[ProtectedRoute] --> MP[MyAppointmentsPage] --> AC[AppointmentCard]
    App --> PR3["ProtectedRoute role=doctor"] --> SU[Suspense] --> DP["DoctorPanel (lazy)"]
    LP -. useAuth .-> AP
    NB -. useAuth .-> AP
    PR1 -. useAuth .-> AP
```

| Component | File | Purpose | Props | State | Functions | API calls | Used by |
|---|---|---|---|---|---|---|---|
| `AuthProvider` / `useAuth` | `context/AuthContext.jsx` | Global `{user, token, role}`, saved in localStorage | `children` | `auth` | `login(token,user)`, `logout()` | none | `main.jsx` |
| `ProtectedRoute` | `components/ProtectedRoute.jsx` | Guard: no token → `/`; wrong role → that role's home via `homePathFor` (patient → `/my-appointments`) | `children`, `role?` | none | – | none | `App.jsx` |
| `NavBar` | `components/NavBar.jsx` | Links (`Link`, no reload) by role, logout | none | none | `handleLogout` | none | `App.jsx` |
| `AppointmentCard` | `components/AppointmentCard.jsx` | Display one appointment | `appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel` | none | `formatDate` | **none** (presentational) | `MyAppointmentsPage` |
| `LoginPage` | `pages/LoginPage.jsx` | Login / register toggle | none | `mode, form, message, submitting` | `handleChange`, `handleSubmit` | `POST /auth/login`, `POST /auth/register` | `App.jsx` |
| `BookAppointmentPage` | `pages/BookAppointmentPage.jsx` | Booking form, live fee | none | `doctors, loadingDoctors, doctorId, date, timeSlot, visitType, result, submitting` | `handleSubmit` | `GET /doctors`, `POST /appointments` | `App.jsx` |
| `MyAppointmentsPage` | `pages/MyAppointmentsPage.jsx` | List, filter, cancel | none | `appointments, loading, error, actionError, statusFilter, typeFilter` | `handleCancel`, `handleUnauthorized` | `GET /appointments/my`, `PATCH /appointments/:id/cancel` | `App.jsx` |
| `AdminNotice` | `pages/AdminNotice.jsx` | Static notice: admin role has no features | none | none | – | none | `App.jsx` (route `/admin`, `role="admin"`) |
| `DoctorPanel` | `pages/DoctorPanel.jsx` | Table of all appointments; button moves a row to its next status | none | `appointments, loading, error, actionError, updatingId` | `moveToNextStatus`, `handleUnauthorized`, `formatDate` | `GET /appointments`, `PATCH /appointments/:id/status` | `App.jsx` via `React.lazy` |

**Props flow:** `MyAppointmentsPage` owns the data and passes each field plus `handleCancel` down as `onCancel`. The card calls `onCancel(appointmentNo)` (an event travels **up**), the page finds the `_id`, calls the API and updates its own state (data travels **down** again).

---

## 6. Backend Request Flow

Every request first passes the global `requestLogger`. Routes below show the extra middleware.

| Method | Endpoint | Route file | Controller function | Model | Body / params | Success response | Purpose |
|---|---|---|---|---|---|---|---|
| POST | `/api/v1/auth/register` | `authRoutes.js` | `register` | User | `{name,email,password,phone}` | 201 `{user}` | Create patient (role forced) |
| POST | `/api/v1/auth/login` | `authRoutes.js` | `login` | User | `{email,password}` | 200 `{token,user}` | Verify password, sign JWT 1h |
| GET | `/api/v1/doctors` | `doctorRoutes.js` | `listDoctors` | Doctor | – | 200 `{doctors}` + `X-Cache` | Cached list |
| PATCH | `/api/v1/doctors/:id` | `doctorRoutes.js` (`authGuard`, `authorize('doctor')`) | `toggleAvailability` | Doctor | `:id` | 200 `{doctor}` | Toggle availability, `cache.del` |
| POST | `/api/v1/appointments` | `appointmentRoutes.js` (`authGuard`, `authorize('patient')`, `validateAppointment`) | `bookAppointment` | Appointment, Doctor | `{doctorId,date,timeSlot,visitType}` | 201 `{appointment}` | Book |
| GET | `/api/v1/appointments/my` | `appointmentRoutes.js` (`authGuard`, `authorize('patient')`) | `myAppointments` | Appointment | – | 200 `{appointments}` | Own list |
| PATCH | `/api/v1/appointments/:id/cancel` | `appointmentRoutes.js` (`authGuard`) | `cancelAppointment` | Appointment | `:id` | 200 `{appointment}` | Cancel (owner check inside controller → 403) |
| PATCH | `/api/v1/appointments/:id/status` | `appointmentRoutes.js` (`authGuard`, `authorize('doctor')`) | `updateStatus` | Appointment | `:id`, optional `{status}` | 200 `{appointment}` | Next status |
| GET | `/api/v1/appointments` | `appointmentRoutes.js` (`authGuard`, `authorize('doctor')`) | `listAllAppointments` | Appointment (populates patient and doctor name) | – | 200 `{appointments}` | Doctor Panel list (extra endpoint) |

Error codes: 400 validation/business rule, 401 missing/bad token or wrong password, 403 wrong role/not owner, 404 unknown route/record, 409 duplicate/slot taken, 500 anything unexpected (generic message).

```mermaid
sequenceDiagram
    actor User
    participant Form as BookAppointmentPage
    participant API as apiFetch (fetch)
    participant MW as requestLogger → authGuard → authorize → validateAppointment
    participant Ctl as bookAppointment
    participant DB as MongoDB
    participant Bus as appointmentEvents
    participant Rem as reminderListener
    User->>Form: click "Book appointment"
    Form->>API: POST /appointments + Bearer token
    API->>MW: HTTP request
    MW->>Ctl: req.user + valid body
    Ctl->>DB: Doctor.findById
    Ctl->>DB: Appointment.findOne (clash?)
    alt clash
        Ctl-->>Form: 409 message
    else free
        Ctl->>DB: Appointment.create (fee computed on server)
        Ctl->>Bus: emit appointment-booked
        Ctl-->>Form: 201 {appointment}
        Bus->>Rem: run listener (2 s, background)
    end
    Form->>Form: setResult → UI shows appointmentNo or error
```

---

## 7. Database Design

**Collections:** `users`, `doctors`, `appointments` (Mongoose pluralises the model names `User`, `Doctor`, `Appointment`).

| Collection | Field | Type | Rules |
|---|---|---|---|
| User | name | String | required |
| | email | String | required, unique, lowercase |
| | password | String | required, `select:false`, stored as bcrypt hash |
| | phone | String | match `/^\d{10}$/` |
| | role | String | enum patient/doctor/admin, default patient |
| Doctor | name, specialization | String | required |
| | consultationFee | Number | required, min 100, max 5000 |
| | isAvailable | Boolean | default true |
| Appointment | appointmentNo | String | required, unique (`MS` + timestamp + 3 digits) |
| | patientId | ObjectId → User | required |
| | doctorId | ObjectId → Doctor | required |
| | date | Date | required, stored at 00:00 UTC |
| | timeSlot | String | enum of 8 slots, required |
| | visitType | String | enum in-person/video, default in-person |
| | fee | Number | min 0, computed on server |
| | status | String | enum booked/checked-in/in-consultation/completed/cancelled, default booked |

All three have `timestamps: true` (`createdAt`, `updatedAt`).
**Indexes on Appointment:** `{doctorId:1, date:1, timeSlot:1}` (clash check) and `{patientId:1, date:-1}` (my appointments).

```mermaid
erDiagram
    USER ||--o{ APPOINTMENT : "patientId"
    DOCTOR ||--o{ APPOINTMENT : "doctorId"
    USER { string name string email string password string phone string role }
    DOCTOR { string name string specialization number consultationFee boolean isAvailable }
    APPOINTMENT { string appointmentNo date date string timeSlot string visitType number fee string status }
```

There is no link between a doctor-role `User` and a `Doctor` document (the paper's schemas have none), so any doctor-role user can toggle any doctor's availability and advance any appointment's status.

---

## 8. Important Code Explanations

**Database connection – `config/db.js`:** `mongoose.connect(process.env.MONGO_URI)`; `server.js` only calls `app.listen` after it succeeds, and exits if it fails.

**Middleware order – `server.js`:** `cors` → `express.json()` → `requestLogger` → routes → `notFound` → `errorHandler`. Order matters: the 404 handler only runs if no route matched, and the error handler must be last to catch errors from everything above. Express 5 forwards errors from `async` controllers to it automatically, so there are no try/catch blocks in controllers.

**`requestLogger`:** records `Date.now()`, then `res.on('finish', …)` prints method, path, `res.statusCode`, elapsed ms *after* the response is sent, which is the only place the final status is known.

**`authGuard`:** splits `Authorization: Bearer <token>`, `jwt.verify` with `JWT_SECRET` (throws if bad/expired), sets `req.user = {id, role}`, otherwise 401.
**`authorize(...roles)`:** a function that *returns* middleware (closure over `roles`), 403 if `req.user.role` isn't listed.

**Login – `authController.login`:** `User.findOne(...).select('+password')` (needed because of `select:false`), `bcrypt.compare`, then `jwt.sign({id, role}, secret, {expiresIn:'1h'})`. The same 401 message is used for unknown email and wrong password so attackers can't tell which was wrong.

**Booking – `appointmentController.bookAppointment`:** finds the doctor (400 if missing/unavailable) → `toUtcMidnight(date)` → `findOne({doctorId,date,timeSlot,status:{$ne:'cancelled'}})` for 409 → `calculateFee` (client `fee` never read) → `Appointment.create` → `appointmentEvents.emit(...)` (not awaited) → 201.

**Fee rule – `utils/calculateFee.js`:** `Math.round(fee * 0.8)` for video. The same rule is repeated in `BookAppointmentPage` only for the live preview; the server's value is the real one.

**Caching – `doctorController`:** `cache.get('doctors:all')` → HIT (header set, return) else query MongoDB, `cache.set`, header MISS. `toggleAvailability` calls `cache.del('doctors:all')`. TTL 60 s set once in `utils/cache.js`. `.lean()` returns plain objects, which are safe to cache.

**Events – `events/appointmentEvents.js`:** `class AppointmentEvents extends EventEmitter {}` and `module.exports = new AppointmentEvents()`; because Node caches modules, every `require` gets the same instance. `reminderListener.js` registers `.on('appointment-booked', async …)` once (required at the top of `server.js`). `emit` runs the listener synchronously up to its first `await`, then the controller carries on and responds, so the 2 s delay never blocks the response. The `try/catch` inside stops a listener failure from crashing Node.

**Error handler:** checks `err.name === 'ValidationError'` (400, list of messages), `err.code === 11000` (409), `err.name === 'CastError'` (400), bad JSON (400), otherwise logs the message and sends a generic 500.

**Status flow – `updateStatus`:** `STATUS_FLOW = [booked, checked-in, in-consultation, completed]`; next status = element after the current index. If the body names a status that isn't exactly the next one → 400; completed/cancelled → 400.

**React – `AuthContext`:** `useState(loadSavedAuth)` (lazy initial state reads localStorage once), `login`/`logout` update both state and localStorage; `role` is derived from `user.role` rather than stored, so it can't drift. `useAuth()` is a small wrapper around `useContext`.

**React – derived fee (`BookAppointmentPage`):** `selectedDoctor = doctors.find(...)` and `payableFee = ...` are plain variables computed on every render from `doctorId` and `visitType` state; no `useState` for the fee, so it can never be out of sync.

**React – `useEffect` fetching (`MyAppointmentsPage`):** effect with `[]` runs once after the first render: `try` set data, `catch` set error (401 → logout), `finally` `setLoading(false)`.

**React – filters:** `appointments.filter(a => (status==='All' || a.status===status) && (type==='All' || a.visitType===type))` computed during render from the two dropdown states; no extra request.

**React – cancel without re-fetch:** the response contains the updated appointment; `appointments.map(a => a._id === target._id ? data.appointment : a)` swaps just that one (the response is populated, so the doctor name stays).

**Lazy loading – `App.jsx`:** `lazy(() => import('./pages/DoctorPanel'))` makes Vite emit a separate file; `Suspense` shows the fallback while it downloads. `ProtectedRoute role="doctor"` sits *outside* `Suspense`, so non-doctors are redirected before the chunk is requested.

**`apiFetch`:** builds URL from `VITE_API_URL`, adds JSON + Bearer headers, throws an `Error` carrying `.status` when `!response.ok` (fetch doesn't throw on 4xx/5xx by itself), so pages can check `err.status === 401`.

---

## 9. Architecture Decisions

| Decision | Reason | Alternative | Why not |
|---|---|---|---|
| `fetch` | Built in, zero dependencies; paper allows it | Axios | extra package for no gain |
| Context for auth, local state elsewhere | Auth is needed by NavBar, routes and pages; everything else is page-local | Zustand/Redux | overkill, extra dependency |
| Token + user saved in localStorage | Refresh keeps you logged in | Memory only | refresh would log out; fine for an exam app (note: localStorage is readable by XSS) |
| `ProtectedRoute` has an optional `role` prop | One component handles both token and role guard | Separate `RoleRoute` | one more file for 2 lines |
| `role` derived from `user` | One source of truth | Store separately | can drift out of sync |
| Express 5 | Async errors reach the error handler without try/catch | Express 4 + `express-async-errors` | extra package |
| Controllers throw, one error handler maps Mongoose errors | One place for 400/409 mapping | try/catch in every controller | repetition |
| Date stored at 00:00 UTC | Equality works for the clash check | Store full datetime | same day, different time wouldn't match |
| Clash check = `findOne` before `create` | What the paper hints; simple | Unique partial index | not required; discussed in the scaling analysis (race condition remains on one instance too under heavy simultaneous load) |
| `fee` and `appointmentNo` generated on the server | Clients can't be trusted | Accept client values | tampering |
| One cache key `doctors:all` | One `cache.del` invalidates | Per-doctor keys | more bookkeeping |
| Emit the event without `await` | Response must not wait for reminder | `await` the listener | would add 2 s to the API |
| Seed script creates doctor/admin users | Register must ignore `role` | Allow role in register | privilege escalation |
| Plain CSS, one stylesheet | Small app, native CSS preferred | CSS modules/Tailwind | not needed |
| Extra `/admin` notice page; wrong-role redirects use `homePathFor(role)` | Paper defines an admin role but no admin features, so an admin landed on a patient page and saw a misleading error | Leave admin on `/my-appointments`; or redirect all wrong roles to `/my-appointments` | Misleading error; and a role check there would redirect admin to itself forever |
| Added `GET /appointments` (doctor only) and a working Doctor Panel | Scenario says doctors move patients through the visit; the status endpoint needed a screen and a list to act on | Keep the placeholder panel the paper asks for | Visit flow would be unusable from the UI; chosen for a better demo at the cost of one extra endpoint and about 100 lines |
| Any doctor-role user can update any doctor/appointment | Schemas have no User↔Doctor link | Add `userId` to Doctor | not in the paper's entity list |
| Status endpoint accepts optional `{status}` | Paper says "next status" *and* "backward or skipped move returns 400" | Only auto-advance | skip/backward couldn't be tested |

---

## 10. Application Execution

**Needs:** Node.js 18+ (built with 24), npm, MongoDB running locally (or Atlas URI).

```bash
# backend
cd backend
cp .env.example .env     # set MONGO_URI, JWT_SECRET, PORT
npm install
npm run seed             # demo data
npm start                # http://localhost:5000

# frontend (new terminal)
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev              # http://localhost:5173
```

| Variable | Where | Meaning |
|---|---|---|
| `MONGO_URI` | backend/.env | Mongo connection string (default local: `mongodb://127.0.0.1:27017/medislot`) |
| `JWT_SECRET` | backend/.env | Secret used to sign tokens |
| `PORT` | backend/.env | API port (5000) |
| `VITE_API_URL` | frontend/.env | API base URL |

Demo logins (password `password123`): patient@medislot.com, doctor@medislot.com, admin@medislot.com.

---

## 11. Viva Preparation

1. **What is the MERN stack?** MongoDB (database), Express (server framework), React (UI), Node.js (runtime). React calls Express over HTTP, Express uses Mongoose to talk to MongoDB.
2. **Trace what happens when a patient clicks "Book appointment".** `handleSubmit` → `apiFetch` POST with token → `requestLogger` → `authGuard` → `authorize('patient')` → `validateAppointment` → `bookAppointment` → Mongoose → MongoDB → 201 JSON → `setResult` → message shown.
3. **Why a derived value instead of state for the fee?** It can be computed from `doctorId` and `visitType`; storing it too creates two sources of truth that can go out of sync. Plain variables are recomputed each render.
4. **What does `useEffect(() => {...}, [])` do?** Runs after the first render only. I use it to fetch data once when the page opens.
5. **Why `finally { setLoading(false) }`?** It runs on success and failure, so the spinner never gets stuck.
6. **What are props and what's a callback prop?** Props are read-only inputs from a parent. `onCancel` is a function passed down so the child can notify the parent; the card doesn't know about the API.
7. **Why is `AppointmentCard` presentational?** Same card is reusable and testable; the page owns data and side effects.
8. **How does `ProtectedRoute` work?** Reads `token` from context; if missing returns `<Navigate to="/" />`; with `role` prop it also checks `role`; otherwise renders children.
9. **What does `React.lazy` do and how do you prove it?** It loads a component with a dynamic `import()` only when first rendered. `npm run build` shows a separate `DoctorPanel-*.js` file and the Network tab shows it downloading only on `/doctor`.
10. **Did lazy loading reduce the main bundle?** Slightly: 271.01 → 270.40 kB, with the panel in its own 2.55 kB chunk. Gzip totals are about the same. It matters more as the doctor-only code grows.
11. **Why `Link` instead of `<a>`?** `Link` changes the URL with the History API without a full page reload.
12. **How does authentication work?** Login verifies the bcrypt hash and signs a JWT `{id, role}` valid 1 h. The client sends it as `Authorization: Bearer`. `authGuard` verifies the signature and expiry.
13. **bcrypt vs encryption?** bcrypt is a one-way salted hash; you can only compare, not decrypt. `select:false` also keeps it out of queries.
14. **401 vs 403?** 401 = not authenticated (no/invalid token). 403 = authenticated but not allowed (wrong role or not the owner).
15. **What is middleware?** A function `(req, res, next)` that runs before the controller and can end the request or call `next()`. Order of `app.use` is the order it runs.
16. **Why must the error handler be registered last?** Express passes errors only to handlers registered after the code that raised them; the 4-argument signature marks it as an error handler.
17. **Why return the same message for wrong email and wrong password?** Not revealing which one was wrong protects against account guessing.
18. **Explain the 409 logic and its weakness.** `findOne` for the same doctor/date/slot with status not cancelled → 409. It's check-then-insert, so two simultaneous requests could both pass; a unique partial index would fix it.
19. **Why store the date at midnight UTC?** So `2030-05-01` from any client compares equal in the clash query.
20. **How does node-cache work here?** `cache.get('doctors:all')` returns data → `X-Cache: HIT`; otherwise MongoDB → `cache.set` (60 s TTL) → `MISS`. Doctor `PATCH` calls `cache.del` so the next GET is fresh. Measured avg: MISS 14.8 ms, HIT 2.9 ms.
21. **How does the EventEmitter keep the API fast?** The controller `emit`s and immediately responds. The listener's 2 s `setTimeout` runs afterwards; the log shows the POST line before `[REMINDER] done`.
22. **Why export one shared instance?** Node caches modules, so controller and listener use the same emitter object; two `new` instances would not hear each other.
23. **What breaks with 3 instances?** Per-instance cache (stale data) → Redis; in-process events lost/not shared → queue + worker; clash check race → unique partial index. Cause: state held inside one process; stateless services keep state externally.
24. **What does `ValidationError`/`11000`/`CastError` map to?** 400 with message list / 409 "already exists" / 400 "Invalid id".
25. **What does `lean()` do?** Returns plain JS objects instead of Mongoose documents: faster and safe to cache.
26. **What does `populate('doctorId','name specialization')` do?** Replaces the stored ObjectId with the doctor's name and specialization (a second query done by Mongoose).
27. **Why are fee and appointmentNo generated on the server?** The client can't be trusted; the server ignores any `fee` sent.
28. **Which Richardson level?** Level 2: resources + HTTP verbs + status codes; no HATEOAS links.
29. **Why does register ignore `role`?** Otherwise anyone could register as a doctor or admin. Role is hard-coded to `patient`; doctors are created in the DB/seed.
30. **How does the frontend handle an expired token?** A 401 from the API makes the page call `logout()` and navigate to `/`.
31. **Why compound indexes?** `{doctorId,date,timeSlot}` makes the clash query fast; `{patientId,date:-1}` matches the "my appointments newest first" query.
32. **`async/await` vs promises?** Same thing; `await` pauses the function until the promise resolves, making code read top-to-bottom. Used in controllers and `apiFetch`.

### Common short questions (quick answers)

**What is lazy loading?** Loading code only when it is needed. `React.lazy(() => import('./pages/DoctorPanel'))` makes Vite put `DoctorPanel` in its own JS file, downloaded the first time that route is opened. `Suspense` shows "Loading doctor tools…" while it downloads. Evidence: `npm run build` lists a separate `DoctorPanel-*.js`, and the Network tab loads it only on `/doctor`.

**HTTP status codes used in this project:**

| Code | Meaning | Where it happens here |
|---|---|---|
| 200 OK | Request worked, here is the data | login, list doctors, my appointments, cancel, status change |
| 201 Created | Request worked and a new record was created | register, book appointment |
| 400 Bad Request | The client sent something invalid | bad date/slot/doctorId (`validateAppointment`), doctor unavailable, cancelling a non-booked appointment, skipped/backward status move, schema validation error, invalid ObjectId |
| 401 Unauthorized | Not logged in: token missing, invalid or expired (or wrong password) | `authGuard`, `login` |
| 403 Forbidden | Logged in, but not allowed | wrong role (`authorize`), cancelling someone else's appointment |
| 404 Not Found | Route or record does not exist | unknown URL (`notFound`), unknown appointment/doctor id |
| 409 Conflict | Clashes with existing data | slot already booked, email already registered |
| 500 Internal Server Error | Unexpected server bug | `errorHandler` fallback with a generic message (no stack trace) |

**Why 400 and not 500 for bad input?** 4xx means the client made the mistake and can fix it; 5xx means the server failed. Returning the right class tells the frontend whether to show a form error or a "try again later" message.

**Why 401 and 403 are different:** 401 = "who are you?" (identity missing or wrong). 403 = "I know who you are, but you may not do this."

**Why 201 for booking and 200 for cancel?** Booking creates a new resource (201). Cancel changes an existing one (200).

**Why do we do X?** (answer pattern for any code section: say what it does, then the problem it prevents)
- *`select: false` on password:* the hash never appears in query results by accident.
- *`bcrypt.hash(password, 10)`:* one-way salted hash; 10 = cost factor (slower to brute force).
- *Same message for wrong email and wrong password:* does not reveal which accounts exist.
- *Server computes `fee` and `appointmentNo`:* the client cannot be trusted to set prices.
- *Register ignores `role`:* otherwise anyone could make themselves a doctor or admin.
- *`validateAppointment` before the controller:* cheap checks answer 400 without touching the database.
- *`toUtcMidnight(date)`:* two bookings on the same day compare equal in the clash check.
- *`await` the DB calls but not the event `emit`:* the reminder must not delay the response.
- *`cache.del('doctors:all')` on PATCH:* otherwise users would see stale availability for up to 60 s.
- *Derived `payableFee` instead of state:* one source of truth, cannot go out of sync.
- *`finally { setLoading(false) }`:* loading ends on both success and failure.
- *`ProtectedRoute` outside `Suspense`:* wrong-role users are redirected before the chunk is downloaded.
- *`AppointmentCard` never calls the API:* reusable, only displays and reports events upward.
- *Update state from the cancel response:* no extra request and the UI changes instantly.

---

## 12. Known Limitations

- **Screenshots/PDF/GitHub are manual:** I did not take the Postman/Compass/Network-tab (Slow 3G) screenshots, make the PDF, or create the public repo. The README has a checklist.
- **Timings:** MISS/HIT numbers in the README were measured with `curl`, not Postman; re-record in Postman for the report.
- **Bundle:** main bundle did not get smaller with lazy loading (explained in README §6).
- **Doctor ↔ Doctor document link:** none (per the paper's schemas), so any doctor-role user can manage any doctor/appointment.
- **DoctorPanel** goes beyond the paper (which asks only for a heading and placeholder): it lists all appointments and moves each to the next status. There is still no UI for `PATCH /doctors/:id` (availability toggle); that endpoint was tested with curl and Thunder Client only.
- **Doctor panel access:** any doctor-role user sees every appointment and can advance any of them (no User↔Doctor link in the schemas).
- **Admin role** exists in the schema but has no features (none requested). Admin login lands on `/admin`, a notice page saying so. This page and route are an addition beyond the paper's route table. A non-patient who opens `/my-appointments` by URL sees "This page is for patient accounts only." (the API returns 403).
- **Race condition** in the slot check remains (see §6/§9 and README §9); no unique partial index was added.
- **Tests:** no automated test suite. I manually tested every endpoint with `curl` (success + 400/401/403/404/409 paths, status flow, cache MISS/HIT/invalidation) and the UI with a headless Chromium run (login, protected redirects, booking, duplicate-slot error, filters, cancel with no re-fetch, 401 logout, lazy chunk only loading for doctors, mobile width). Real Postman/Thunder Client runs were not done.
- **Environment:** needs a running MongoDB; JWT secret in `.env` is a dev value; `bcrypt` is a native module (installed fine on Windows/Node 24).
- **Security:** token is stored in localStorage (XSS-readable); no rate limiting; fine for an exam, not for production.
