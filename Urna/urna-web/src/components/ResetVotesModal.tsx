"use client";

import { useRef, useState, type FormEvent } from "react";

import { RESET_CONFIRMATION } from "@/lib/reset";

const GENERIC_ERROR = "Não foi possível zerar os votos. Tente novamente.";

interface ResetVotesModalProps {
  isOpen: boolean;
  username: string;
  onCancel: () => void;
  onReset: () => void;
}

export default function ResetVotesModal({
  isOpen,
  username,
  onCancel,
  onReset,
}: ResetVotesModalProps) {
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);

  if (!isOpen) return null;

  const canConfirm =
    confirmation.trim() === RESET_CONFIRMATION && password.length > 0 && !isSaving;

  const clearFields = () => {
    setConfirmation("");
    setPassword("");
    setError(null);
  };

  const cancelar = () => {
    if (isSaving) return;
    clearFields();
    onCancel();
  };

  const zerar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canConfirm || savingRef.current) return;

    savingRef.current = true;
    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/votes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, confirmation }),
      }).catch(() => {
        throw new Error(GENERIC_ERROR);
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? GENERIC_ERROR);
      }

      clearFields();
      onReset();
    } catch (requestError) {
      setError(
        requestError instanceof Error && requestError.message
          ? requestError.message
          : GENERIC_ERROR,
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 overflow-y-auto p-4">
      <form
        onSubmit={zerar}
        role="dialog"
        aria-modal="true"
        aria-labelledby="zerar-votos-titulo"
        className="bg-secondary p-6 md:p-8 border-4 border-btnTxt rounded-2xl w-full max-w-lg text-center text-btnTxt shadow-2xl"
      >
        <h3 id="zerar-votos-titulo" className="text-2xl font-bold mb-4">
          Zerar votos
        </h3>
        <p className="text-lg mb-6">
          Isso apaga todos os votos registrados e não pode ser desfeito. Gere o
          PDF antes, se quiser guardar o resultado.
        </p>

        <div className="space-y-4 text-left">
          <div>
            <label htmlFor="zerar-confirmacao" className="mb-1 block font-bold">
              Digite {RESET_CONFIRMATION} para confirmar
            </label>
            <input
              id="zerar-confirmacao"
              type="text"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value.toUpperCase())}
              autoComplete="off"
              disabled={isSaving}
              className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-3 text-lg text-primary outline-none transition focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="zerar-senha" className="mb-1 block font-bold">
              Senha
            </label>
            <input
              id="zerar-senha"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              disabled={isSaving}
              className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-3 text-lg text-primary outline-none transition focus:border-primary"
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-100 px-4 py-3 font-semibold text-red-800"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-center gap-4">
          <button
            type="button"
            onClick={cancelar}
            disabled={isSaving}
            className="border-2 border-btnTxt px-6 py-2 rounded text-xl font-bold hover:bg-btnTxt hover:text-secondary transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canConfirm}
            className="bg-red-700 text-white px-6 py-2 rounded text-xl font-bold hover:bg-red-800 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? "Zerando..." : "Zerar votos"}
          </button>
        </div>
      </form>
    </div>
  );
}
