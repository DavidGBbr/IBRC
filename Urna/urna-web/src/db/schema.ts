import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const ballots = pgTable(
  "ballots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    status: text("status", { enum: ["in_progress", "completed"] })
      .notNull()
      .default("in_progress"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("ballots_status_idx").on(table.status)],
);

export const ballotVotes = pgTable(
  "ballot_votes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ballotId: uuid("ballot_id")
      .notNull()
      .references(() => ballots.id, { onDelete: "cascade" }),
    stageId: text("stage_id").notNull(),
    selectedCandidates: text("selected_candidates")
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    isBlank: boolean("is_blank").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("ballot_votes_ballot_stage_unique").on(table.ballotId, table.stageId),
  ],
);

export type Ballot = typeof ballots.$inferSelect;
export type BallotVote = typeof ballotVotes.$inferSelect;
