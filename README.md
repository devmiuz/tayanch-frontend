# Tayanch Evaluator — Web Portal (React)

The web client for employers and mentors, who run mock interviews, vacancies and
applications, and for the administrator, who reviews suspicious events. It talks to the
same FastAPI backend as the Android app.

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
# shown in the privacy policy; use the developer name of the Play Console account
VITE_DEVELOPER_NAME=
VITE_CONTACT_EMAIL=
```

Production build: `npm run build` (type-checks with `tsc`, then bundles).

## Login

```
+998900000000  /  Interview2026!      (interviewer, demo account)
```

The administrator signs in on the same page. That account exists only when
`TAYANCH_ADMIN_PHONE` and `TAYANCH_ADMIN_PASSWORD` are set on the backend.

## Screens

1. **Login** (`/login`) — phone + password. The backend hashes with Argon2id and
   enforces single-session concurrency, same as the mobile app.
2. **Dashboard** (`/`) — live mock-interview queue (polls every 5s). Each row
   shows the candidate's name, major, level, learning score and aggregate score,
   with **Accept** / **Reject** actions. Requires an `INTERVIEWER`-role JWT.
3. **Evaluation Room** (`/room/:id`) — split layout:
   - **Left:** Agora video (or a dev placeholder) plus the ephemeral RTC token /
     channel / uid, proving the token-negotiation lifecycle.
   - **Right:** candidate context (major, level, average answer time, learning & aggregate
     scores) and the evaluation form — a 0–100 score slider and notes textarea.
     Submitting posts the score; the server accepts it only from the interviewer
     actually assigned to that room, and sanitizes the notes (Pillar 1).
4. **Vacancies** (`/vacancies`) — employer/admin vacancy management: a table of
   job postings with **add** (modal form), **edit** (pre-filled modal), and
   **delete** (confirmation dialog) backed by role-gated CRUD endpoints. Every
   free-text field is sanitized server-side before storage (Pillar 1).
5. **Applications** (`/applications`) — candidates who applied to the employer's own
   vacancies: open the resume, accept or reject.
6. **Security** (`/` for the administrator) — suspicious events with risk scores (confirm,
   dismiss, block or unblock the account), the change log, and reports about questions.
7. **Delete account** (`/delete-account`) — open to everybody: a candidate closes their
   account with a code from Telegram. Google Play needs this address. The host must serve
   `index.html` for it, as for every other route.
8. **Privacy policy** (`/privacy`, English with `?lang=en`) — open to everybody, linked from
   the app and from Play Console. It describes what the code does: change both together. Without
   the two `VITE_` values above it says that the contact is not given yet.

## Security in the portal

The portal only displays; the server decides. The numbers match the code comments and the
other READMEs.

| # | Measure | Where |
|---|---------|-------|
| · | The server checks the role on every request; hiding a page is only convenience | `src/lib/api.ts`, backend `security/deps.py` |
| 15 | One live session per account; "Sign out" also ends it on the server | `src/auth.tsx` |
| 28 | Closing a candidate's account without the app | `src/pages/DeleteAccount.tsx` |
| 23 | Sign-ins are logged; 5 failures lock the number for 15 minutes | backend |
| 30 | Fraud events are decided by a person | `src/pages/Security.tsx` |
| · | Change log: who changed a score, an application or an account | `src/pages/Security.tsx` |

Known limits: the access token is kept in `localStorage`, and the portal does not refresh
it, so the user signs in again after 15 minutes. The password is protected by TLS only
(the RSA sealing of pillar 7 is in the app).

## Agora modes

- **Dev** (no credentials on the backend): the room shows a placeholder and the
  token panel displays a labelled `DEV-AGORA-TOKEN`. Everything else works.
- **Production**: set `TAYANCH_AGORA_APP_ID` / `APP_CERTIFICATE` on the backend.
  The SDK loads from CDN, joins the channel with the server-issued token, and
  publishes the local camera/mic.
