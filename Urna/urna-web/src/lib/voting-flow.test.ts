import { describe, expect, it } from "vitest";

import { getPostVoteRoute } from "./voting-flow";

describe("getPostVoteRoute", () => {
  it("navigates to the thank-you screen after the last stage", () => {
    expect(getPostVoteRoute(6, 7)).toBe("/agradecimento");
  });

  it("keeps the voter in the ballot before the last stage", () => {
    expect(getPostVoteRoute(5, 7)).toBeNull();
  });
});
