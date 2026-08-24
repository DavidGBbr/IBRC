export const RESULT_USERNAME = "admin";
export const RESULT_PASSWORD = "ibrc2026";

export function canAccessResults(username: string, password: string): boolean {
  return username === RESULT_USERNAME && password === RESULT_PASSWORD;
}
