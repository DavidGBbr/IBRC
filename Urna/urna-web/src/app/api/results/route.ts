import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getDb } from "@/db";
import { ballotVotes, ballots } from "@/db/schema";
import { aggregateCompletedVotes } from "@/lib/voting";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const rows = await db
      .select({
        stageId: ballotVotes.stageId,
        selectedCandidates: ballotVotes.selectedCandidates,
        isBlank: ballotVotes.isBlank,
      })
      .from(ballotVotes)
      .innerJoin(ballots, eq(ballotVotes.ballotId, ballots.id))
      .where(eq(ballots.status, "completed"));

    return NextResponse.json(aggregateCompletedVotes(rows), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Erro ao consultar resultados:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar os resultados. Tente novamente." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
