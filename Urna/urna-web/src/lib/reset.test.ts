import { describe, expect, it } from "vitest";

import { validateResetRequest } from "./reset";

describe("validateResetRequest", () => {
  it("accepts admin credentials with the confirmation word", () => {
    expect(
      validateResetRequest({
        username: "admin",
        password: "ibrc2026",
        confirmation: "ZERAR",
      }),
    ).toEqual({ ok: true });
  });

  it("trims the confirmation word", () => {
    expect(
      validateResetRequest({
        username: "admin",
        password: "ibrc2026",
        confirmation: "  ZERAR ",
      }),
    ).toEqual({ ok: true });
  });

  it("rejects a wrong confirmation word with 400", () => {
    expect(
      validateResetRequest({
        username: "admin",
        password: "ibrc2026",
        confirmation: "zerar",
      }),
    ).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects missing or non-string fields with 400", () => {
    expect(validateResetRequest(null)).toMatchObject({ ok: false, status: 400 });
    expect(
      validateResetRequest({ username: "admin", confirmation: "ZERAR" }),
    ).toMatchObject({ ok: false, status: 400 });
    expect(
      validateResetRequest({
        username: 1,
        password: "ibrc2026",
        confirmation: "ZERAR",
      }),
    ).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects wrong credentials with 401", () => {
    expect(
      validateResetRequest({
        username: "admin",
        password: "errada",
        confirmation: "ZERAR",
      }),
    ).toMatchObject({ ok: false, status: 401 });
  });
});
