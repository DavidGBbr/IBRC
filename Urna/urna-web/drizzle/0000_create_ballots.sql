CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "ballots" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "status" text DEFAULT 'in_progress' NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "completed_at" timestamptz,
  CONSTRAINT "ballots_status_check" CHECK ("status" IN ('in_progress', 'completed'))
);

CREATE TABLE IF NOT EXISTS "ballot_votes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "ballot_id" uuid NOT NULL,
  "stage_id" text NOT NULL,
  "selected_candidates" text[] DEFAULT ARRAY[]::text[] NOT NULL,
  "is_blank" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "ballot_votes_ballot_stage_unique" UNIQUE("ballot_id", "stage_id"),
  CONSTRAINT "ballot_votes_ballot_id_fkey" FOREIGN KEY ("ballot_id") REFERENCES "ballots"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "ballots_status_idx" ON "ballots" USING btree ("status");
