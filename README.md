# Tayanch — Interviewer Web Portal (React)

The lightweight web client interviewers use to conduct 1-to-1 mock interviews —
"Part 2" of the Tayanch dual-client architecture. It talks to the same FastAPI
backend as the Android candidate app.

## Stack

Vite + React 18 + TypeScript + Tailwind CSS + React Router. The Agora Web SDK is
loaded lazily from CDN **only when real credentials are configured**, so it is
not a build-time dependency and the portal builds/runs with zero Agora setup.

## Run

```bash
cd admin-panel
npm install
npm run dev          # → http://localhost:5173
```

The backend must be running on `http://localhost:8000` (the origin allow-listed
by the API's CORS config). Override the API base with a `.env` file:

```
VITE_API_BASE=http://localhost:8000
```

Production build: `npm run build` (type-checks with `tsc`, then bundles).

## Login

```
+998900000000  /  Interview2026!
```

## Screens

1. **Login** (`/login`) — phone + password. The backend hashes with Argon2id and
   enforces single-session concurrency, same as the mobile app.
2. **Dashboard** (`/`) — live mock-interview queue (polls every 5s). Each row
   shows the candidate's name, major, level, learning score and aggregate score,
   with **Accept** / **Reject** actions. Requires an `INTERVIEWER`-role JWT.
3. **Evaluation Room** (`/room/:id`) — split layout:
   - **Left:** Agora video (or a dev placeholder) plus the ephemeral RTC token /
     channel / uid, proving the token-negotiation lifecycle.
   - **Right:** candidate context (major, level, focus time, learning & aggregate
     scores) and the evaluation form — a 0–100 score slider and notes textarea.
     Submitting posts the score; the server accepts it only from the interviewer
     actually assigned to that room, and sanitizes the notes (Pillar 1).
4. **Vacancies** (`/vacancies`) — employer/admin vacancy management: a table of
   job postings with **add** (modal form), **edit** (pre-filled modal), and
   **delete** (confirmation dialog) backed by role-gated CRUD endpoints. Every
   free-text field is sanitized server-side before storage (Pillar 1).

## Agora modes

- **Dev** (no credentials on the backend): the room shows a placeholder and the
  token panel displays a labelled `DEV-AGORA-TOKEN`. Everything else works.
- **Production**: set `TAYANCH_AGORA_APP_ID` / `APP_CERTIFICATE` on the backend.
  The SDK loads from CDN, joins the channel with the server-issued token, and
  publishes the local camera/mic.
