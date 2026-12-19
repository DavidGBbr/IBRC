# Reset votes from the results screen

## Intent

Church leadership needs to clear test ballots before the real election, or start a new round, without touching the database by hand. The results screen gets a "Zerar votos" button that deletes every ballot only after an explicit confirmation.

## Goals

- One button on `/resultado`, visible only after login.
- Deleting is impossible without a confirmation step in the UI.
- The server refuses the reset unless the request carries the admin credentials.
- After a reset, the screen shows every candidate with zero votes.

## Non-goals

- No undo, soft delete or archive of old ballots.
- No change to how results are read (`GET /api/results` stays open, as today).
- No new login system.

## Anti-goals

- A reset that any visitor can trigger by calling the API without credentials.
- A single accidental click that wipes the election.

## Constraints

- Deleting rows from `ballots` removes their `ballot_votes` through `ON DELETE CASCADE` (`drizzle/0000_create_ballots.sql`).
- Credentials stay `admin` / `ibrc2026` from `src/lib/result-access.ts`, by David's decision on 2026-12-18. These values ship in the client bundle, so the server check only stops casual or accidental calls, not someone who reads the JavaScript.

## Approaches

1. **Server check with the existing admin credentials** (chosen by David). `DELETE /api/votes` validates `username` and `password` with `canAccessResults` on the server. No new configuration; protection is as strong as the public password.
2. **Server check with a secret Vercel variable** (`RESET_PASSWORD`). Real protection, but needs a new secret managed in Vercel. Recommended by Claude, not chosen.
3. **Client-only confirmation.** Rejected: anyone could wipe the election with one HTTP call.

## Design

- **API:** `DELETE /api/votes` with JSON body `{ username, password, confirmation }`.
  - `400` when the body is not valid JSON or `confirmation !== "ZERAR"`.
  - `401` when `canAccessResults(username, password)` is false.
  - `200 { deletedBallots: number }` after `DELETE FROM ballots` (cascade clears the votes).
  - `500` with a Portuguese message on database errors.
- **Validation** lives in `src/lib/reset.ts` (`validateResetRequest`) so it is unit-tested without a database.
- **UI** on `/resultado`:
  - Red "Zerar votos" button next to "Gerar PDF".
  - Opens a modal: warning that it deletes every vote and cannot be undone, a hint to generate the PDF first, a text field to type `ZERAR` and a password field.
  - The confirm button stays disabled until the field reads `ZERAR` and a password is typed.
  - The login username is reused; the password is asked again because the page clears it after login.
  - On success, the modal closes and results reload. On failure, the modal shows the server message.

## Left to the builder (Claude's calls)

- No ballot count in the modal: no endpoint returns it today, and adding one is out of scope.
- The modal is a small dedicated component instead of extending `Modal.tsx`, because it needs form fields.
