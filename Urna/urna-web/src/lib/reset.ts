import { canAccessResults } from "./result-access";

export const RESET_CONFIRMATION = "ZERAR";

export type ResetValidation =
  | { ok: true }
  | { ok: false; status: 400 | 401; error: string };

export function validateResetRequest(body: unknown): ResetValidation {
  if (typeof body !== "object" || body === null) {
    return { ok: false, status: 400, error: "Dados inválidos para zerar os votos." };
  }

  const { username, password, confirmation } = body as Record<string, unknown>;

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    typeof confirmation !== "string"
  ) {
    return { ok: false, status: 400, error: "Dados inválidos para zerar os votos." };
  }

  if (confirmation.trim() !== RESET_CONFIRMATION) {
    return { ok: false, status: 400, error: `Digite ${RESET_CONFIRMATION} para confirmar.` };
  }

  if (!canAccessResults(username, password)) {
    return { ok: false, status: 401, error: "Usuário ou senha inválidos." };
  }

  return { ok: true };
}
