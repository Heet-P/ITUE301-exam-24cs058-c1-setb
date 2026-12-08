# MediSlot – Clinic Appointment Booking System

ITUE301 Open-Book Practical Examination, Set B.
Stack: React (Vite) + Express.js + MongoDB (Mongoose), `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`.

```
/frontend   React + Vite client
/backend    Express REST API (/api/v1)
/docs       raw build output used for the bundle-size table
review.md   full technical guide + viva preparation
```

## 1. MongoDB setup

1. Install MongoDB Community Server and start it (default `mongodb://127.0.0.1:27017`), or create a free Atlas cluster.
2. Copy the env file and fill it in:
   ```bash
   cd backend
   cp .env.example .env      # MONGO_URI, JWT_SECRET, PORT
   ```
3. Seed demo data (4 doctors, one with `isAvailable: false`, plus 3 users):
   ```bash
   npm run seed
   ```
   Demo logins (password `password123` for all): `patient@medislot.com`, `doctor@medislot.com`, `admin@medislot.com`.
   The doctor/admin accounts are created by the seed script because `/auth/register` always creates a `patient`.

## 2. Run the backend

```bash
cd backend
npm install
npm start            # same as: node server.js  ->  http://localhost:5000
```

## 3. Run the frontend

```bash
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev              # http://localhost:5173
npm run build            # production build (used for the bundle table)
```

## 4. API endpoints (all under `/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a patient (bcrypt hash, role forced to `patient`) |
| POST | `/auth/login` | Public | Verify password, return JWT (`id`, `role`, 1h) |
| GET | `/doctors` | Public | List doctors (cached 60 s, `X-Cache` header) |
| PATCH | `/doctors/:id` | Doctor | Toggle `isAvailable`, clears cache |
| POST | `/appointments` | Patient | Book (400 / 409 / 201) |
| GET | `/appointments/my` | Patient | Own appointments, newest first, doctor populated |
| PATCH | `/appointments/:id/cancel` | Owner only | Cancel a `booked` appointment (403 if not owner) |
| PATCH | `/appointments/:id/status` | Doctor | Move to the next status (forward only) |
| GET | `/appointments` | Doctor | List all appointments for the Doctor Panel (extra endpoint beyond the 8 required) |

## 5. Richardson Maturity Model

**Level 2.** Each resource has its own URL (`/doctors`, `/appointments/:id`) and the API uses the right HTTP verbs (GET/POST/PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409).
It is not Level 3 because responses do not contain hypermedia links (HATEOAS) telling the client what it can do next.

## 6. Bundle size (Task 2)

Raw output is in `docs/build-before-lazy.txt` and `docs/build-after-lazy.txt`.

| Build | Main JS bundle | Gzip | Extra chunks |
|---|---|---|---|
| Before lazy loading (static `import DoctorPanel`) | 271.01 kB | 85.45 kB | none |
| After lazy loading (`React.lazy` + `Suspense`) | 270.40 kB | 85.79 kB | `DoctorPanel-*.js` 2.55 kB (1.00 kB gzip) |

The main bundle shrinks by about 0.6 kB because `DoctorPanel` moved into its own 2.55 kB chunk; the gzip total is about the same. The saving is small because the panel is a small page; the benefit grows with the size of the doctor-only code, which patients never download. The Network tab shows the chunk is requested only when a doctor opens `/doctor` (a patient visiting `/doctor` is redirected before the chunk loads).

## 7. Cache response times (Task 5b)

`GET /api/v1/doctors`, measured on localhost with 3 MISS and 3 HIT (each MISS was forced by a doctor `PATCH /doctors/:id`).

| Run | MISS (MongoDB) | HIT (node-cache) |
|---|---|---|
| 1 | 28.1 ms | 2.9 ms |
| 2 | 9.6 ms | 2.0 ms |
| 3 | 6.7 ms | 3.9 ms |
| **Average** | **14.8 ms** | **2.9 ms** |

These numbers were taken with `curl` (`time_total`). Re-record them in Postman for the PDF report, your values will differ slightly.

A HIT is about 5x faster on average because it is answered from process memory and skips the MongoDB round trip.

## 8. Background reminder evidence (Task 5c)

`POST /appointments` replies `201` immediately; the 2-second SMS simulation runs afterwards in the event listener. Server console:

```
[REMINDER] start 2026-12-08T08:06:17.795Z - MS1796717177758371 (Dr. Asha Mehta, 2030-05-01 09:00)
[POST] [/api/v1/appointments] [201] [64 ms]
...
[REMINDER] done 2026-12-08T08:06:19.807Z - MS1796717177758371
```

The request log line (64 ms) appears before `[REMINDER] done` (about 2 s later).

## 9. Scaling analysis (Task 5d)

1. **node-cache:** each instance has its own memory, so after a doctor toggles availability only one instance's cache is cleared and the other two serve stale data for up to 60 s. Replace it with a shared **Redis** cache.
2. **EventEmitter:** events stay inside the instance that emitted them and are lost if it restarts, so reminders can be dropped or unevenly handled. Replace it with a **message queue** (BullMQ/Redis or RabbitMQ) and a separate worker.
3. **Slot-clash check:** `findOne` then `create` is check-then-insert, so two patients on different instances can both pass the check and double-book. Add a **unique partial index** on `{doctorId, date, timeSlot}` (status not cancelled) so MongoDB rejects the second write and the API returns 409.
4. **Stateless design:** all three problems come from keeping state inside one process. A stateless service keeps cache, queue and uniqueness in shared external stores, so any instance can serve any request and instances can be added or removed freely.

## 10. Error mapping (Task 4)

`backend/middleware/errorHandler.js` converts database errors to JSON with no stack trace:

| Error | Status | Example response |
|---|---|---|
| Mongoose `ValidationError` | 400 | `{"success":false,"message":"Phone must be a 10-digit number","errors":[...]}` |
| Duplicate key (`11000`) | 409 | `{"success":false,"message":"email already exists"}` |
| `CastError` (bad ObjectId) | 400 | `{"success":false,"message":"Invalid _id: xyz"}` |

## 11. Report screenshots checklist

- [ ] MyAppointmentsPage with status badges and both filters
- [ ] Postman: `POST /appointments` returning 201
- [ ] Postman: 409 for a double-booked slot
- [ ] Build output with the `DoctorPanel` chunk + Network tab under Slow 3G
- [ ] Postman headers: `X-Cache: MISS` then `HIT`
- [ ] Console log: POST response logged before `[REMINDER] done`
- [ ] MongoDB Compass showing a saved Appointment document

Repository name must be `itue301-exam-[roll-number]-[batch]`. Never commit the real `.env`.
