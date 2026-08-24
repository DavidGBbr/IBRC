import { describe, expect, it } from "vitest";

import { canAccessResults } from "./result-access";

describe("canAccessResults", () => {
  it("accepts the configured fake credentials", () => {
    expect(canAccessResults("admin", "ibrc2026")).toBe(true);
  });

  it("rejects invalid credentials", () => {
    expect(canAccessResults("admin", "senha-incorreta")).toBe(false);
    expect(canAccessResults("outro-usuario", "ibrc2026")).toBe(false);
  });
});
