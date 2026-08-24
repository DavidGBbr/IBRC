import { ETAPAS } from "../constants/etapas";

export type VoteSubmission = {
  ballotId?: string;
  stageId: string;
  selectedCandidateIds: string[];
  isBlank: boolean;
};

export type ValidatedVote = VoteSubmission;

export type Results = Record<string, Record<string, number>>;

export type PersistedVote = {
  stageId: string;
  selectedCandidates: string[];
  isBlank: boolean;
};

type ValidationError = { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateVoteSubmission(
  input: unknown,
): ValidatedVote | ValidationError {
  if (!isRecord(input)) {
    return { error: "O corpo da requisição é inválido." };
  }

  const { ballotId, stageId, selectedCandidateIds, isBlank } = input;

  if (ballotId !== undefined && typeof ballotId !== "string") {
    return { error: "O identificador da cédula é inválido." };
  }

  if (
    typeof stageId !== "string" ||
    !Array.isArray(selectedCandidateIds) ||
    typeof isBlank !== "boolean"
  ) {
    return { error: "Os dados do voto estão incompletos." };
  }

  if (!selectedCandidateIds.every((candidateId) => typeof candidateId === "string")) {
    return { error: "Os candidatos selecionados são inválidos." };
  }

  const etapa = ETAPAS.find((candidateStage) => candidateStage.id === stageId);

  if (!etapa) {
    return { error: "O cargo informado não existe." };
  }

  const candidateIds = selectedCandidateIds as string[];
  const uniqueCandidateIds = new Set(candidateIds);

  if (uniqueCandidateIds.size !== candidateIds.length) {
    return { error: "Não é permitido selecionar o mesmo candidato duas vezes." };
  }

  const validCandidateIds = new Set(etapa.candidatos.map((candidate) => candidate.id));

  if (candidateIds.some((candidateId) => !validCandidateIds.has(candidateId))) {
    return { error: "Um ou mais candidatos não pertencem a este cargo." };
  }

  if (isBlank && candidateIds.length > 0) {
    return { error: "Um voto em branco não pode conter candidatos." };
  }

  if (!isBlank && candidateIds.length < etapa.minCandidatos) {
    return { error: `Selecione pelo menos ${etapa.minCandidatos} candidato(s).` };
  }

  if (candidateIds.length > etapa.maxCandidatos) {
    return { error: `Selecione no máximo ${etapa.maxCandidatos} candidato(s).` };
  }

  return {
    ...(ballotId !== undefined ? { ballotId } : {}),
    stageId,
    selectedCandidateIds: candidateIds,
    isBlank,
  };
}

export function createEmptyResults(): Results {
  return Object.fromEntries(
    ETAPAS.map((etapa) => [
      etapa.nome,
      Object.fromEntries([
        ...etapa.candidatos.map((candidate) => [candidate.nome, 0]),
        ["Voto em Branco", 0],
      ]),
    ]),
  );
}

export function aggregateCompletedVotes(rows: PersistedVote[]): Results {
  const results = createEmptyResults();

  for (const row of rows) {
    const etapa = ETAPAS.find((candidateStage) => candidateStage.id === row.stageId);

    if (!etapa) {
      continue;
    }

    if (row.isBlank) {
      results[etapa.nome]["Voto em Branco"] += 1;
      continue;
    }

    const candidateNames = new Map(
      etapa.candidatos.map((candidate) => [candidate.id, candidate.nome]),
    );

    for (const candidateId of row.selectedCandidates) {
      const candidateName = candidateNames.get(candidateId);

      if (candidateName) {
        results[etapa.nome][candidateName] += 1;
      }
    }
  }

  return results;
}
