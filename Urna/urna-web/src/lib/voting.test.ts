import { describe, expect, it } from "vitest";

import { ETAPAS } from "../constants/etapas";
import {
  aggregateCompletedVotes,
  createEmptyResults,
  validateVoteSubmission,
} from "./voting";

describe("validateVoteSubmission", () => {
  it("accepts the configured candidate IDs within a stage limit", () => {
    expect(
      validateVoteSubmission({
        stageId: "diacono",
        selectedCandidateIds: ["diacono-alexandro"],
        isBlank: false,
      }),
    ).toEqual({
      stageId: "diacono",
      selectedCandidateIds: ["diacono-alexandro"],
      isBlank: false,
    });
  });

  it("rejects an unknown candidate for a valid stage", () => {
    expect(
      validateVoteSubmission({
        stageId: "diacono",
        selectedCandidateIds: ["unknown"],
        isBlank: false,
      }),
    ).toEqual({ error: expect.any(String) });
  });

  it("rejects a non-blank vote with no candidates and accepts a blank vote", () => {
    expect(
      validateVoteSubmission({
        stageId: "diacono",
        selectedCandidateIds: [],
        isBlank: false,
      }),
    ).toEqual({ error: expect.any(String) });

    expect(
      validateVoteSubmission({
        stageId: "diacono",
        selectedCandidateIds: [],
        isBlank: true,
      }),
    ).toEqual({
      stageId: "diacono",
      selectedCandidateIds: [],
      isBlank: true,
    });
  });

  it("rejects duplicate candidates", () => {
    expect(
      validateVoteSubmission({
        stageId: "secretaria",
        selectedCandidateIds: ["secretaria-priscilla", "secretaria-priscilla"],
        isBlank: false,
      }),
    ).toEqual({ error: expect.any(String) });

  });
});

describe("results", () => {
  it("creates every configured stage and candidate with zero counts", () => {
    const results = createEmptyResults();

    expect(Object.keys(results)).toHaveLength(ETAPAS.length);
    expect(results["Diácono"]).toMatchObject({
      "1.Alexandro": 0,
      "Voto em Branco": 0,
    });
  });

  it("aggregates selected candidates and blank votes", () => {
    const results = aggregateCompletedVotes([
      {
        stageId: "diacono",
        selectedCandidates: ["diacono-alexandro", "diacono-ari"],
        isBlank: false,
      },
      {
        stageId: "diacono",
        selectedCandidates: [],
        isBlank: true,
      },
    ]);

    expect(results["Diácono"]).toMatchObject({
      "1.Alexandro": 1,
      "2.Ari": 1,
      "Voto em Branco": 1,
    });
  });
});
