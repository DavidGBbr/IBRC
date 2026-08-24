# Neon Persistence for Urna IBRC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persist complete anonymous IBRC ballots in Neon PostgreSQL and serve centralized results through the Next.js application.

**Architecture:** Keep the fixed election configuration in `src/constants/etapas.ts` with stable IDs for stages and candidates. Use Drizzle ORM with the `neon-serverless` driver and a Node.js `Pool` in route handlers, storing an `in_progress` or `completed` ballot plus one vote row per stage. The browser submits each confirmed stage to `/api/votes`; `/api/results` aggregates only completed ballots.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Drizzle ORM, `@neondatabase/serverless`, Neon PostgreSQL, Vitest, jsPDF, Tailwind CSS 4.

**Spec:** `docs/superpowers/specs/2026-08-23-neon-persistence-design.md`

## Global Constraints

- Each voter uses their own device; no authentication or voter identity is added.
- Cargoes and candidates remain hardcoded in `src/constants/etapas.ts`, but persisted values use stable IDs rather than display text.
- `DATABASE_URL` is server-only and must never be committed or exposed through a `NEXT_PUBLIC_*` variable.
- Results count only ballots with `status = 'completed'`.
- The browser must not persist votes in `localStorage` or send result JSON through a query string.
- A failed vote request must keep the current stage open and allow retry.
- Validate all stage and candidate IDs on the server against `ETAPAS`.

---

### Task 1: Add the Neon/Drizzle data layer and migration

**Files:**
- Create: `src/db/schema.ts`
- Create: `src/db/index.ts`
- Create: `drizzle/0000_create_ballots.sql`
- Create: `.env.example`
- Modify: `.gitignore`
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Produces `ballots`, `ballotVotes`, and `getDb()` for the API tasks.
- `ballots.status` is the union `'in_progress' | 'completed'`.
- `ballotVotes.selectedCandidates` is a PostgreSQL `text[]` containing stable candidate IDs.

- [ ] **Step 1: Add the runtime dependencies.**

Run from `urna-web`:

```bash
npm install drizzle-orm @neondatabase/serverless
npm install -D vitest
```

Expected: `package.json` and `package-lock.json` contain the new dependencies and npm exits successfully.

- [ ] **Step 2: Add the environment template and ignore rule.**

Create `.env.example` with exactly:

```dotenv
DATABASE_URL=
```

Ensure `.gitignore` contains `.env*` while allowing `.env.example`:

```gitignore
.env*
!.env.example
```

- [ ] **Step 3: Define the Drizzle schema.**

In `src/db/schema.ts`, define a `ballots` table with UUID primary key, enum-like status text, `created_at`, and nullable `completed_at`. Define `ballot_votes` with UUID primary key, `ballot_id` foreign key with cascade delete, `stage_id`, `selected_candidates` as `text[]`, `is_blank`, and `created_at`; add a unique constraint on `(ballot_id, stage_id)`.

- [ ] **Step 4: Implement lazy server-only database access.**

In `src/db/index.ts`, export:

```ts
export function getDb(): ReturnType<typeof drizzle>;
```

Read `process.env.DATABASE_URL` only inside `getDb()`, throw a clear configuration error when it is missing, create a `Pool({ connectionString: databaseUrl })` from `@neondatabase/serverless`, and return `drizzle(pool, { schema })` from `drizzle-orm/neon-serverless`. Do not instantiate the pool at module import time so `next build` can load route modules without a local secret. Use this driver because `neon-http` does not support Drizzle transactions.

- [ ] **Step 5: Add the SQL migration.**

Create `drizzle/0000_create_ballots.sql` that enables `pgcrypto`, creates `ballots`, creates `ballot_votes`, adds the foreign key and unique constraint, and adds an index on `ballots.status`. Use `gen_random_uuid()` and `timestamptz default now()`.

- [ ] **Step 6: Check the data layer.**

Run:

```bash
npm run lint
npx tsc --noEmit
```

Expected: both commands pass; the migration contains no credentials.

- [ ] **Step 7: Commit the data layer.**

```bash
git add package.json package-lock.json .env.example .gitignore src/db drizzle
git commit -m "feat: add Neon Drizzle persistence layer"
```

### Task 2: Add pure voting validation and aggregation with tests

**Files:**
- Create: `src/lib/voting.ts`
- Create: `src/lib/voting.test.ts`
- Modify: `src/constants/etapas.ts`
- Modify: `package.json`

**Interfaces:**
- `VoteSubmission = { ballotId?: string; stageId: string; selectedCandidateIds: string[]; isBlank: boolean }`.
- `validateVoteSubmission(input: unknown): ValidatedVote | { error: string }` validates the payload and returns normalized IDs.
- `createEmptyResults(): Results` returns every configured stage and candidate with zero counts.
- `aggregateCompletedVotes(rows): Results` increments candidate and blank counts from database rows.

- [ ] **Step 1: Write failing tests for stable IDs and validation.**

Add Vitest cases proving that:

```ts
it('accepts the configured candidate IDs within a stage limit', () => {
  expect(validateVoteSubmission({
    stageId: 'diacono',
    selectedCandidateIds: ['diacono-alexandro'],
    isBlank: false,
  })).toEqual({
    stageId: 'diacono',
    selectedCandidateIds: ['diacono-alexandro'],
    isBlank: false,
  });
});

it('rejects an unknown candidate for a valid stage', () => {
  expect(validateVoteSubmission({
    stageId: 'diacono',
    selectedCandidateIds: ['unknown'],
    isBlank: false,
  })).toEqual({ error: expect.any(String) });
});

it('rejects a non-blank vote with no candidates and accepts a blank vote', () => {
  expect(validateVoteSubmission({ stageId: 'diacono', selectedCandidateIds: [], isBlank: false }))
    .toEqual({ error: expect.any(String) });
  expect(validateVoteSubmission({ stageId: 'diacono', selectedCandidateIds: [], isBlank: true }))
    .toEqual({ stageId: 'diacono', selectedCandidateIds: [], isBlank: true });
});
```

- [ ] **Step 2: Run the focused tests and verify they fail.**

Run:

```bash
npx vitest run src/lib/voting.test.ts
```

Expected: FAIL because the stable-ID configuration and pure functions do not exist yet.

- [ ] **Step 3: Convert `ETAPAS` to stable IDs without changing display text.**

Change each stage to `{ id, nome, minCandidatos, maxCandidatos, candidatos: [{ id, nome }] }`. Preserve the current Portuguese names and order. Use IDs such as `diacono`, `tesoureiro`, `secretario-financas`, `secretaria`, `superintendente`, `secretario-ebd`, `comissao-exames-contas`; candidate IDs must be unique within their stage and stable across display-number changes.

- [ ] **Step 4: Implement validation and result aggregation.**

`validateVoteSubmission` must reject non-object payloads, unknown stage IDs, non-string candidate IDs, duplicate IDs, unknown candidates, values outside the configured min/max, and the combinations `isBlank=false` with zero candidates or `isBlank=true` with any candidates. `createEmptyResults` must use display names as output keys. `aggregateCompletedVotes` must map persisted IDs to display names and ignore no configured candidate; it must increment `Voto em Branco` for blank rows.

- [ ] **Step 5: Add aggregation tests and run them.**

Test that an empty result has all seven stages, that a multi-candidate vote increments each selected candidate once, and that a blank vote increments only `Voto em Branco`. Run:

```bash
npx vitest run src/lib/voting.test.ts
```

Expected: PASS.

- [ ] **Step 6: Add test scripts and commit.**

Set `test` to `vitest run` and `test:watch` to `vitest`. Run `npm test`, then commit:

```bash
git add src/constants/etapas.ts src/lib package.json package-lock.json
git commit -m "feat: add stable voting configuration and validation"
```

### Task 3: Implement vote registration and result APIs

**Files:**
- Create: `src/app/api/votes/route.ts`
- Create: `src/app/api/results/route.ts`

**Interfaces:**
- `POST /api/votes` accepts JSON matching `VoteSubmission` and returns `{ ballotId: string, completed: boolean }`.
- `GET /api/results` returns `Results` with `Cache-Control: no-store`.
- Route handlers use Node.js runtime and never expose database credentials.

- [ ] **Step 1: Implement `POST /api/votes` input parsing and validation.**

Parse JSON, call `validateVoteSubmission`, return HTTP 400 for invalid payloads, and allow an omitted `ballotId` only for the first stage. For a supplied `ballotId`, load an `in_progress` ballot; return HTTP 409 if it is already completed and HTTP 404 if it does not exist.

- [ ] **Step 2: Implement transactional ballot creation and stage insertion.**

Use `db.transaction(async (tx) => ...)`. Create an `in_progress` ballot when no ID is supplied, insert one `ballot_votes` row, and use the final configured stage ID to decide completion. Before completing, verify the transaction contains one vote row for every configured stage; then update the ballot to `completed` with `completed_at = new Date()`. Map unique-constraint conflicts to HTTP 409 and database failures to HTTP 500 with a generic JSON error.

- [ ] **Step 3: Implement `GET /api/results`.**

Select vote rows joined to ballots where status is `completed`, pass them to `aggregateCompletedVotes`, return JSON, and set `dynamic = 'force-dynamic'` plus `Cache-Control: no-store` so new votes appear on refresh.

- [ ] **Step 4: Run static checks.**

Run:

```bash
npm test
npm run lint
npx tsc --noEmit
```

Expected: PASS. Without `DATABASE_URL`, only the request-time database access should fail; module loading and build-time type checking must succeed.

- [ ] **Step 5: Commit the APIs.**

```bash
git add src/app/api
git commit -m "feat: add ballot and results APIs"
```

### Task 4: Connect the voting screen to the API

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/components/Modal.tsx`

**Interfaces:**
- The page stores only the active `ballotId`, selected candidate IDs, current stage, and UI state in React memory.
- Confirmation sends `{ ballotId, stageId, selectedCandidateIds, isBlank }` to `/api/votes`.

- [ ] **Step 1: Replace text-based candidate state with stable IDs.**

Render `candidato.nome`, select by `candidato.id`, and use the selected IDs to build confirmation messages. Remove the `Votos` type, local aggregate state, localStorage reads/writes/removal, and the client-side result calculation.

- [ ] **Step 2: Implement asynchronous vote confirmation.**

Make confirmation `async`, set `isSaving`, call `fetch('/api/votes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(...) })`, parse an error message on non-2xx, save the returned `ballotId`, and only then close the modal, clear selections, and call `proximo()`. Keep the modal open on failure and show a generic retryable error.

- [ ] **Step 3: Prevent duplicate submissions.**

Extend `Modal` with a `disabled?: boolean` prop and disable both modal buttons while saving. Pass `disabled={isSaving}` and show `Salvando...` on the confirm button during the request.

- [ ] **Step 4: Update keyboard behavior and result navigation.**

Number keys toggle candidate IDs by index, `0` opens blank vote, Enter confirms or opens confirmation, and Ctrl+R calls `router.push('/resultado')` without constructing a query string. Reset the ballot ID and error state when restarting after completion.

- [ ] **Step 5: Verify the page behavior statically.**

Run:

```bash
npm test
npm run lint
npx tsc --noEmit
```

Expected: PASS, with no `localStorage` reference in `src/`.

- [ ] **Step 6: Commit the voting UI integration.**

```bash
git add src/app/page.tsx src/components/Modal.tsx
git commit -m "feat: persist confirmed votes through the API"
```

### Task 5: Load centralized results and update project documentation

**Files:**
- Modify: `src/app/resultado/page.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `README.md`

**Interfaces:**
- Results page fetches `GET /api/results` and renders `Results`.
- Browser PDF generation remains unchanged except for the new data source.

- [ ] **Step 1: Replace query-string parsing.**

Remove `useSearchParams`, `Suspense`, and JSON decoding. Fetch `/api/results` in `useEffect`, display loading/error states, and render the returned object. Keep the PDF and “Voltar para a Urna” actions.

- [ ] **Step 2: Update page metadata and language.**

Set `metadata.title` to `Urna IBRC`, `metadata.description` to a Portuguese description of the voting application, and `<html lang="pt-BR">`.

- [ ] **Step 3: Document setup and migration.**

Replace the starter README content with commands for `npm install`, copying `.env.example` to `.env.local`, setting `DATABASE_URL`, applying `drizzle/0000_create_ballots.sql` in Neon, running `npm test`, `npm run lint`, `npm run build`, `npm run dev`, and explain that cargoes/candidates are configured in `src/constants/etapas.ts`.

- [ ] **Step 4: Verify no client-side persistence remains.**

Run:

```bash
rg -n "localStorage|searchParams|votos=" src || true
npm test
npm run lint
npx tsc --noEmit
```

Expected: the search returns no application references and all checks pass.

- [ ] **Step 5: Commit results, metadata, and docs.**

```bash
git add src/app/resultado/page.tsx src/app/layout.tsx README.md
git commit -m "feat: load centralized voting results"
```

### Task 6: Run the production verification and local Neon smoke test

**Files:**
- Modify if needed: files identified by verification failures only.

- [ ] **Step 1: Run the complete local checks.**

Run:

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

Expected: all commands pass.

- [ ] **Step 2: Apply the migration to Neon.**

With `DATABASE_URL` set only in `.env.local`, execute the contents of `drizzle/0000_create_ballots.sql` in the Neon SQL editor or an approved PostgreSQL client. Confirm that `ballots` and `ballot_votes` exist and that the unique constraint on `(ballot_id, stage_id)` is present.

- [ ] **Step 3: Smoke-test a complete ballot.**

Run `npm run dev`, submit one valid vote for every configured stage from the browser, confirm the final screen, open `/resultado`, and verify the selected candidates and blank counts. Refresh `/resultado` from a second browser context and confirm the same centralized counts appear.

- [ ] **Step 4: Check repository safety.**

Run:

```bash
git status --short
git grep -n "npg_\|postgresql://" -- ':!.env.local' || true
```

Expected: `.env.local` is ignored, no credential appears in tracked files, and only intended project changes remain.

- [ ] **Step 5: Commit any verification fixes and report the result.**

If a verification failure requires a code change, add a focused commit with the fix and rerun the failing command. Report the exact commands that passed and whether the Neon smoke test was executed.
