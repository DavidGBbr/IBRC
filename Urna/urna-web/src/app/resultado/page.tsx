"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import jsPDF from "jspdf";
import { useRouter } from "next/navigation";

import type { Results } from "@/lib/voting";
import ResetVotesModal from "@/components/ResetVotesModal";
import { canAccessResults } from "@/lib/result-access";

export const dynamic = "force-dynamic";

export default function Resultado() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [resultados, setResultados] = useState<Results | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let isCancelled = false;
    setIsLoading(true);

    const carregarResultados = async () => {
      try {
        const response = await fetch("/api/results", { cache: "no-store" });
        const payload = (await response.json()) as Results | { error?: string };

        if (!response.ok) {
          const message =
            typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : "Não foi possível carregar os resultados.";
          throw new Error(
            message,
          );
        }

        if (!isCancelled) {
          setResultados(payload as Results);
        }
      } catch (requestError) {
        if (!isCancelled) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Não foi possível carregar os resultados.",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void carregarResultados();

    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated, reloadKey]);

  const entrar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canAccessResults(username, password)) {
      setLoginError("Usuário ou senha inválidos.");
      return;
    }

    setLoginError(null);
    setPassword("");
    setIsAuthenticated(true);
  };

  const gerarPDF = () => {
    if (!resultados) return;

    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text("Resultado da Votação", 15, 20);

    let y = 30;
    doc.setFontSize(12);

    Object.entries(resultados).forEach(([etapaNome, etapaResultados]) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }

      doc.setFont("helvetica", "bold");
      doc.text(etapaNome, 15, y);
      y += 7;

      doc.setFont("helvetica", "normal");
      Object.entries(etapaResultados).forEach(([candidato, votos]) => {
        const label =
          candidato === "Voto em Branco"
            ? `Branco: ${votos} votos`
            : `${candidato}: ${votos} votos`;
        doc.text(`- ${label}`, 20, y);
        y += 6;
      });
      y += 5;
    });

    doc.save("resultado_votacao.pdf");
  };

  if (!isAuthenticated) {
    return (
      <main className="min-h-[100svh] bg-primary px-4 py-6 text-white sm:px-6 sm:py-10 flex items-center justify-center">
        <section className="w-full max-w-md rounded-[2rem] bg-secondary p-6 text-primary shadow-2xl sm:p-10">
          <div className="mx-auto w-20 sm:w-24">
            <Image
              src="/ico/ibrc.ico"
              alt="Logo IBRC"
              width={160}
              height={160}
              className="h-auto w-full drop-shadow-md"
              priority
            />
          </div>

          <h1 className="mt-6 text-center text-2xl font-bold sm:text-3xl">
            Acesso aos resultados
          </h1>
          <p className="mt-2 text-center text-sm text-primary/75 sm:text-base">
            Informe suas credenciais para continuar.
          </p>

          <form onSubmit={entrar} className="mt-7 space-y-4">
            <div>
              <label htmlFor="resultado-usuario" className="mb-1 block font-bold">
                Usuário
              </label>
              <input
                id="resultado-usuario"
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                required
                className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-3 text-lg text-primary outline-none transition focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="resultado-senha" className="mb-1 block font-bold">
                Senha
              </label>
              <input
                id="resultado-senha"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                className="w-full rounded-xl border-2 border-primary/20 bg-white px-4 py-3 text-lg text-primary outline-none transition focus:border-primary"
              />
            </div>

            {loginError && (
              <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-center font-semibold text-red-800">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-primary px-5 py-3 text-lg font-bold text-white shadow-md transition hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/30"
            >
              Entrar
            </button>
          </form>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-4 w-full rounded-xl border-2 border-primary px-5 py-3 font-bold text-primary transition hover:bg-primary hover:text-secondary"
          >
            Voltar para a Urna
          </button>
        </section>
      </main>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-primary text-white flex items-center justify-center p-10 text-xl">
        Carregando resultados...
      </div>
    );
  }

  if (error || !resultados) {
    return (
      <div className="min-h-screen bg-primary text-white flex flex-col items-center justify-center gap-6 p-10 text-center text-xl">
        <p>{error ?? "Nenhum resultado encontrado."}</p>
        <button
          onClick={() => router.push("/")}
          className="bg-secondary text-primary rounded-xl px-8 py-3 font-bold"
        >
          Voltar para a Urna
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-primary text-white p-4 md:p-8 font-merriweather flex flex-col">
      <h1 className="text-3xl md:text-5xl font-bold text-center text-secondary mb-8 md:mb-12">
        Resultado da Votação
      </h1>

      <div className="flex-1 container mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8 pb-8">
          {Object.entries(resultados).map(([etapaNome, etapaResultados]) => (
            <div
              key={etapaNome}
              className="bg-white/10 border border-white/20 p-5 md:p-6 rounded-2xl backdrop-blur-sm shadow-xl hover:bg-white/15 transition-all duration-300"
            >
              <h3 className="text-secondary text-xl md:text-2xl text-center mb-4 font-bold border-b border-white/10 pb-2">
                {etapaNome}
              </h3>
              <ul className="space-y-2">
                {Object.entries(etapaResultados).map(([candidato, votos]) => (
                  <li
                    key={candidato}
                    className="flex justify-between items-center text-base md:text-lg"
                  >
                    <span className="opacity-90">
                      {candidato === "Voto em Branco" ? "Branco" : candidato}
                    </span>
                    <span className="font-bold bg-secondary/20 px-2 py-0.5 rounded text-secondary">
                      {votos}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4 md:gap-8 pb-8">
        <button
          onClick={gerarPDF}
          className="bg-secondary text-primary border-none rounded-xl px-8 py-3 md:py-4 text-lg md:text-xl font-bold cursor-pointer hover:bg-white hover:scale-105 active:scale-95 transition-all shadow-lg w-full sm:w-auto"
        >
          Gerar PDF
        </button>
        <button
          onClick={() => setResetOpen(true)}
          className="bg-red-700 text-white border-2 border-red-700 rounded-xl px-8 py-3 md:py-4 text-lg md:text-xl font-bold cursor-pointer hover:bg-red-800 transition-all shadow-lg w-full sm:w-auto"
        >
          Zerar votos
        </button>
        <button
          onClick={() => router.push("/")}
          className="bg-primary border-2 border-secondary text-secondary rounded-xl px-8 py-3 md:py-4 text-lg md:text-xl font-bold cursor-pointer hover:bg-secondary hover:text-primary transition-all shadow-lg w-full sm:w-auto"
        >
          Voltar para a Urna
        </button>
      </div>

      <ResetVotesModal
        isOpen={resetOpen}
        username={username}
        onCancel={() => setResetOpen(false)}
        onReset={() => {
          setResetOpen(false);
          setReloadKey((key) => key + 1);
        }}
      />
    </div>
  );
}
