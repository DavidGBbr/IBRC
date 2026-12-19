# Reset Votes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a confirmed "Zerar votos" action on `/resultado` that deletes every ballot through a credential-checked `DELETE /api/votes`.

**Architecture:** Request validation is a pure function in `src/lib/reset.ts`, unit-tested with Vitest. The route handler in `src/app/api/votes/route.ts` gains a `DELETE` export that validates, then runs `DELETE FROM ballots` with Drizzle (cascade clears `ballot_votes`). The results page gets a button and a small dedicated confirmation modal component.

**Tech Stack:** Next.js App Router, TypeScript, Drizzle ORM on Neon Postgres, Tailwind, Vitest.

**Spec:** `Urna/urna-web/docs/superpowers/specs/2026-12-18-reset-votes-design.md`

All paths below are relative to `Urna/urna-web/`. Run commands from that folder.

## Global Constraints

- Credentials: reuse `canAccessResults(username, password)` from `src/lib/result-access.ts` (`admin` / `ibrc2026`). No new env var.
- Confirmation word: `ZERAR` (exact, after trimming whitespace).
- Status codes: `400` invalid JSON or wrong confirmation, `401` bad credentials, `200 { deletedBallots: number }` on success, `500` on database error.
- All user-facing text in Portuguese.
- `GET /api/results` and `POST /api/votes` behavior must not change.
- Do not push to `main` without David's approval: a push deploys to production.

## Review Focus

1. Body with missing or non-string `username`, `password` or `confirmation` must return `400` and delete nothing.
2. Correct confirmation with wrong password must return `401` and delete nothing.
3. Double-clicking the confirm button must send only one request (button disabled while saving).
4. Reset when the database has no ballots must return `200 { deletedBallots: 0 }` and the UI must still reload results.
5. A failed request (network or 500) must keep the modal open with the error message and leave the shown results untouched.

---

### Task 1: Reset validation and `DELETE /api/votes`

**Files:**
- Create: `src/lib/reset.ts`
- Create: `src/lib/reset.test.ts`
- Modify: `src/app/api/votes/route.ts`

**Interfaces:**
- Produces: `RESET_CONFIRMATION = "ZERAR"`; `type ResetValidation = { ok: true } | { ok: false; status: 400 | 401; error: string }`; `validateResetRequest(body: unknown): ResetValidation`.
- Produces: `DELETE /api/votes` accepting `{ username, password, confirmation }`, returning `{ deletedBallots: number }` or `{ error: string }`.

- [ ] **Step 1: Write the failing tests in `src/lib/reset.test.ts`**

```ts
describe("validateResetRequest", () => {
  it("accepts admin credentials with the confirmation word", () => {
    expect(validateResetRequest({ username: "admin", password: "ibrc2026", confirmation: "ZERAR" })).toEqual({ ok: true });
  });
  it("trims the confirmation word", () => {
    expect(validateResetRequest({ username: "admin", password: "ibrc2026", confirmation: "  ZERAR " })).toEqual({ ok: true });
  });
  it("rejects a wrong confirmation word with 400", () => {
    expect(validateResetRequest({ username: "admin", password: "ibrc2026", confirmation: "zerar" })).toMatchObject({ ok: false, status: 400 });
  });
  it("rejects missing or non-string fields with 400", () => {
    expect(validateResetRequest(null)).toMatchObject({ ok: false, status: 400 });
    expect(validateResetRequest({ username: "admin", confirmation: "ZERAR" })).toMatchObject({ ok: false, status: 400 });
    expect(validateResetRequest({ username: 1, password: "ibrc2026", confirmation: "ZERAR" })).toMatchObject({ ok: false, status: 400 });
  });
  it("rejects wrong credentials with 401", () => {
    expect(validateResetRequest({ username: "admin", password: "errada", confirmation: "ZERAR" })).toMatchObject({ ok: false, status: 401 });
  });
});
```

- [ ] **Step 2: Run `npx vitest run src/lib/reset.test.ts`**

Expected: FAIL, module `./reset` not found.

- [ ] **Step 3: Implement `validateResetRequest(body: unknown): ResetValidation` in `src/lib/reset.ts`**

Check shape first (`400`, "Dados inválidos para zerar os votos."), then confirmation (`400`, "Digite ZERAR para confirmar."), then `canAccessResults` (`401`, "Usuário ou senha inválidos.").

- [ ] **Step 4: Run `npx vitest run src/lib/reset.test.ts`**

Expected: 5 tests PASS.

- [ ] **Step 5: Add `export async function DELETE(request: Request)` to `src/app/api/votes/route.ts`**

Parse JSON (invalid → `400` "O corpo da requisição é inválido."), run `validateResetRequest`, return its status and error when not ok. Otherwise `getDb().delete(ballots).returning({ id: ballots.id })` and respond `{ deletedBallots: rows.length }`. Database error → `console.error` and `500` "Não foi possível zerar os votos. Tente novamente.". Reuse the file's `errorResponse`.

- [ ] **Step 6: Run `npm test && npm run lint && npx tsc --noEmit`**

Expected: all tests pass, no lint or type errors.

- [ ] **Step 7: Commit**

```bash
git add src/lib/reset.ts src/lib/reset.test.ts src/app/api/votes/route.ts
git commit -m "feat: add credential-checked vote reset endpoint"
```

### Task 2: "Zerar votos" button and confirmation modal

**Files:**
- Create: `src/components/ResetVotesModal.tsx`
- Modify: `src/app/resultado/page.tsx`
- Modify: `README.md` (one line under "Configuração da eleição")

**Interfaces:**
- Consumes: `DELETE /api/votes` and `RESET_CONFIRMATION` from Task 1.
- Produces: `ResetVotesModal` props `{ isOpen: boolean; username: string; onCancel: () => void; onReset: () => void }`.

- [ ] **Step 1: Create `ResetVotesModal` in `src/components/ResetVotesModal.tsx`**

Client component, same overlay and card styling as `src/components/Modal.tsx`. Content: title "Zerar votos"; text "Isso apaga todos os votos registrados e não pode ser desfeito. Gere o PDF antes, se quiser guardar o resultado."; input labelled "Digite ZERAR para confirmar" (value uppercased on change); password input labelled "Senha"; error area with `role="alert"`; buttons "Cancelar" and "Zerar votos". Confirm stays disabled until `confirmation.trim() === RESET_CONFIRMATION`, password is not empty and no request is in flight. On confirm: `fetch("/api/votes", { method: "DELETE", ... })` with `{ username, password, confirmation }`; on `ok` clear fields and call `onReset()`; otherwise show the response `error` or "Não foi possível zerar os votos. Tente novamente." and stay open. Clear fields on cancel.

- [ ] **Step 2: Wire it into `src/app/resultado/page.tsx`**

Keep `username` after login (only the password is cleared today). Add state `resetOpen` and a `reloadKey` counter added to the `useEffect` dependencies that load results. Add a red "Zerar votos" button after "Gerar PDF" in the bottom button row, same size classes as its neighbors. `onReset` closes the modal and increments `reloadKey`.

- [ ] **Step 3: Add to `README.md` under "Configuração da eleição"**

"A tela `/resultado` tem o botão **Zerar votos**, que apaga todas as cédulas depois de confirmar com `ZERAR` e a senha de administrador."

- [ ] **Step 4: Run `npm test && npm run lint && npm run build`**

Expected: tests pass, no lint errors, build succeeds.

- [ ] **Step 5: Verify in the browser against a local server, without a real database**

`DATABASE_URL` is empty locally, so the reset returns `500`. Check: the button opens the modal; confirm is disabled until `ZERAR` and a password are typed; a wrong password shows "Usuário ou senha inválidos."; the correct password shows the database error in the modal and the modal stays open; "Cancelar" closes it and clears the fields.

- [ ] **Step 6: Commit**

```bash
git add src/components/ResetVotesModal.tsx src/app/resultado/page.tsx README.md
git commit -m "feat: add confirmed vote reset to results screen"
```
