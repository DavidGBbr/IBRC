import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getDb } from "@/db";
import { ballotVotes, ballots } from "@/db/schema";
import { ETAPAS } from "@/constants/etapas";
import { validateResetRequest } from "@/lib/reset";
import { validateVoteSubmission, type ValidatedVote } from "@/lib/voting";

export const runtime = "nodejs";

class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function isValidatedVote(
  value: ValidatedVote | { error: string },
): value is ValidatedVote {
  return !("error" in value);
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return errorResponse("O corpo da requisição é inválido.", 400);
  }

  const validated = validateVoteSubmission(body);

  if (!isValidatedVote(validated)) {
    return errorResponse(validated.error, 400);
  }

  if (
    validated.ballotId !== undefined &&
    !UUID_PATTERN.test(validated.ballotId)
  ) {
    return errorResponse("O identificador da cédula é inválido.", 400);
  }

  if (
    validated.ballotId === undefined &&
    validated.stageId !== ETAPAS[0]?.id
  ) {
    return errorResponse("A votação deve começar pelo primeiro cargo.", 400);
  }

  try {
    const db = getDb();

    const result = await db.transaction(async (tx) => {
      let ballotId = validated.ballotId;

      if (!ballotId) {
        const [createdBallot] = await tx
          .insert(ballots)
          .values({ status: "in_progress" })
          .returning({ id: ballots.id });

        if (!createdBallot) {
          throw new ApiError("Não foi possível criar a cédula.", 500);
        }

        ballotId = createdBallot.id;
      } else {
        const [existingBallot] = await tx
          .select({ id: ballots.id, status: ballots.status })
          .from(ballots)
          .where(eq(ballots.id, ballotId))
          .limit(1);

        if (!existingBallot) {
          throw new ApiError("Cédula não encontrada.", 404);
        }

        if (existingBallot.status === "completed") {
          throw new ApiError("Esta cédula já foi concluída.", 409);
        }
      }

      const currentVotes = await tx
        .select({ stageId: ballotVotes.stageId })
        .from(ballotVotes)
        .where(eq(ballotVotes.ballotId, ballotId));
      const expectedStage = ETAPAS[currentVotes.length];

      if (!expectedStage || expectedStage.id !== validated.stageId) {
        throw new ApiError("A etapa enviada está fora de ordem.", 409);
      }

      await tx.insert(ballotVotes).values({
        ballotId,
        stageId: validated.stageId,
        selectedCandidates: validated.selectedCandidateIds,
        isBlank: validated.isBlank,
      });

      const completed = currentVotes.length + 1 === ETAPAS.length;

      if (completed) {
        await tx
          .update(ballots)
          .set({ status: "completed", completedAt: new Date() })
          .where(
            and(eq(ballots.id, ballotId), eq(ballots.status, "in_progress")),
          );
      }

      return { ballotId, completed };
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ApiError) {
      return errorResponse(error.message, error.status);
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return errorResponse("Esta etapa já foi registrada para a cédula.", 409);
    }

    console.error("Erro ao registrar voto:", error);
    return errorResponse("Não foi possível registrar o voto. Tente novamente.", 500);
  }
}

export async function DELETE(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return errorResponse("O corpo da requisição é inválido.", 400);
  }

  const validation = validateResetRequest(body);

  if (!validation.ok) {
    return errorResponse(validation.error, validation.status);
  }

  try {
    const deleted = await getDb()
      .delete(ballots)
      .returning({ id: ballots.id });

    return NextResponse.json({ deletedBallots: deleted.length });
  } catch (error) {
    console.error("Erro ao zerar votos:", error);
    return errorResponse("Não foi possível zerar os votos. Tente novamente.", 500);
  }
}
