"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { ETAPAS } from "@/constants/etapas";
import Modal from "@/components/Modal";

type VoteApiResponse = {
  ballotId?: string;
  completed?: boolean;
  error?: string;
};

const GENERIC_ERROR = "Não foi possível registrar o voto. Tente novamente.";

export default function Urna() {
  const router = useRouter();
  const [etapaAtualIndex, setEtapaAtualIndex] = useState(0);
  const [ballotId, setBallotId] = useState<string>();
  const [opcoesSelecionadas, setOpcoesSelecionadas] = useState<string[]>([]);
  const [modalConfirmacaoOpen, setModalConfirmacaoOpen] = useState(false);
  const [modalBrancoOpen, setModalBrancoOpen] = useState(false);
  const [modalFinalizacaoOpen, setModalFinalizacaoOpen] = useState(false);
  const [votoEmBranco, setVotoEmBranco] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const etapa = ETAPAS[etapaAtualIndex];
  const nomesSelecionados = etapa.candidatos
    .filter((candidato) => opcoesSelecionadas.includes(candidato.id))
    .map((candidato) => candidato.nome);

  const toggleOpcao = useCallback((candidatoId: string) => {
    setOpcoesSelecionadas((prev) =>
      prev.includes(candidatoId)
        ? prev.filter((id) => id !== candidatoId)
        : [...prev, candidatoId],
    );
  }, []);

  const abrirModalConfirmacao = useCallback(() => {
    const { minCandidatos, maxCandidatos } = etapa;

    if (
      opcoesSelecionadas.length < minCandidatos ||
      opcoesSelecionadas.length > maxCandidatos
    ) {
      setError(
        `ATENÇÃO! Selecione no máximo até ${maxCandidatos} e no mínimo ${minCandidatos}.`,
      );
      return;
    }

    setError(null);
    setVotoEmBranco(false);
    setModalConfirmacaoOpen(true);
  }, [etapa, opcoesSelecionadas.length]);

  const abrirModalBranco = useCallback(() => {
    setError(null);
    setVotoEmBranco(true);
    setModalBrancoOpen(true);
  }, []);

  const proximo = useCallback(() => {
    if (etapaAtualIndex + 1 >= ETAPAS.length) {
      setModalFinalizacaoOpen(true);
    } else {
      setEtapaAtualIndex((prev) => prev + 1);
    }
  }, [etapaAtualIndex]);

  const confirmarVoto = useCallback(async () => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ballotId,
          stageId: etapa.id,
          selectedCandidateIds: votoEmBranco ? [] : opcoesSelecionadas,
          isBlank: votoEmBranco,
        }),
      });
      const payload = (await response.json()) as VoteApiResponse;

      if (!response.ok || !payload.ballotId) {
        throw new Error(payload.error ?? GENERIC_ERROR);
      }

      setBallotId(payload.ballotId);
      setModalConfirmacaoOpen(false);
      setModalBrancoOpen(false);
      setOpcoesSelecionadas([]);
      setVotoEmBranco(false);
      proximo();
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : GENERIC_ERROR,
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    ballotId,
    etapa.id,
    isSaving,
    opcoesSelecionadas,
    proximo,
    votoEmBranco,
  ]);

  const reiniciar = useCallback(() => {
    setModalFinalizacaoOpen(false);
    setEtapaAtualIndex(0);
    setBallotId(undefined);
    setOpcoesSelecionadas([]);
    setVotoEmBranco(false);
    setError(null);
  }, []);

  const verificarResultado = useCallback(() => {
    router.push("/resultado");
  }, [router]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isSaving || modalFinalizacaoOpen) {
        return;
      }

      const key = event.key;

      if (key >= "1" && key <= "9") {
        const candidato = etapa.candidatos[Number.parseInt(key, 10) - 1];

        if (candidato) {
          toggleOpcao(candidato.id);
        }
      }

      if (key === "0") {
        abrirModalBranco();
      }

      if (key === "Enter") {
        if (modalConfirmacaoOpen || modalBrancoOpen) {
          void confirmarVoto();
        } else {
          abrirModalConfirmacao();
        }
      }

      if (event.ctrlKey && key.toLowerCase() === "r") {
        event.preventDefault();
        verificarResultado();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    abrirModalBranco,
    abrirModalConfirmacao,
    confirmarVoto,
    etapa,
    isSaving,
    modalBrancoOpen,
    modalConfirmacaoOpen,
    modalFinalizacaoOpen,
    toggleOpcao,
    verificarResultado,
  ]);

  return (
    <div className="min-h-screen bg-secondary text-mainTxt font-merriweather flex flex-col">
      <section className="flex-1 container mx-auto px-4 pt-10 flex flex-col items-center justify-center">
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 mb-4 md:mb-8">
          <h1 className="text-4xl md:text-6xl text-primary font-bold text-center">
            Urna IBRC
          </h1>
          <div className="w-16 md:w-24 lg:w-32">
            <Image
              src="/ico/ibrc.ico"
              alt="Logo IBRC"
              width={160}
              height={160}
              className="w-full h-auto drop-shadow-md"
            />
          </div>
        </div>

        <div className="text-2xl md:text-3xl text-black mb-8 font-medium text-center">
          Cargo: <span className="font-bold">{etapa.nome}</span>
        </div>

        <div className="w-full max-w-3xl bg-white/5 rounded-2xl p-6 md:p-10 backdrop-blur-sm border border-black/5 shadow-inner">
          <div className="flex flex-col gap-4">
            {etapa.candidatos.map((candidato) => {
              const isSelected = opcoesSelecionadas.includes(candidato.id);

              return (
                <div
                  key={candidato.id}
                  onClick={() => toggleOpcao(candidato.id)}
                  className={`group flex items-center p-4 rounded-xl cursor-pointer transition-all duration-200 border-2 ${
                    isSelected
                      ? "bg-primary/10 border-primary shadow-sm"
                      : "bg-transparent border-transparent hover:bg-black/5"
                  }`}
                >
                  <div
                    className={`w-8 h-8 md:w-10 md:h-10 rounded border-2 flex items-center justify-center mr-4 md:mr-6 transition-colors ${
                      isSelected
                        ? "bg-primary border-primary"
                        : "bg-white border-primary/50"
                    }`}
                  >
                    {isSelected && (
                      <div className="w-4 h-4 md:w-6 md:h-6 bg-white rounded-sm" />
                    )}
                  </div>

                  <span
                    className={`text-xl md:text-3xl select-none ${
                      isSelected ? "text-primary font-bold" : "text-black"
                    }`}
                  >
                    {candidato.nome}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 w-full max-w-3xl rounded-xl bg-red-100 border border-red-700 px-5 py-3 text-center text-red-900 font-semibold"
          >
            {error}
          </div>
        )}

        <div className="mt-12 flex flex-col sm:flex-row gap-6 md:gap-12 w-full max-w-2xl justify-center">
          <button
            onClick={abrirModalBranco}
            disabled={isSaving}
            className="flex-1 bg-brancoBtn text-primary px-8 py-4 rounded-xl text-xl md:text-2xl font-bold hover:bg-white hover:shadow-lg hover:scale-105 active:scale-95 transition-all shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Votar em Branco
          </button>
          <button
            onClick={abrirModalConfirmacao}
            disabled={isSaving}
            className="flex-1 bg-primary text-white px-8 py-4 rounded-xl text-xl md:text-2xl font-bold hover:bg-primary/90 hover:shadow-lg hover:scale-105 active:scale-95 transition-all shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Confirmar Voto
          </button>
        </div>
      </section>

      <div className="h-10" />

      <Modal
        isOpen={modalConfirmacaoOpen}
        title=""
        message={`Você deseja confirmar o voto para: ${nomesSelecionados.join(", ")}`}
        onConfirm={confirmarVoto}
        onCancel={() => setModalConfirmacaoOpen(false)}
        confirmText={isSaving ? "Salvando..." : "Confirmar"}
        disabled={isSaving}
      />

      <Modal
        isOpen={modalBrancoOpen}
        title=""
        message={`Você deseja votar em branco para: ${etapa.nome}`}
        onConfirm={confirmarVoto}
        onCancel={() => setModalBrancoOpen(false)}
        confirmText={isSaving ? "Salvando..." : "Confirmar"}
        disabled={isSaving}
      />

      <Modal
        isOpen={modalFinalizacaoOpen}
        title="Voto Finalizado!"
        message={
          <>
            Sua votação foi registrada com sucesso.
            <br />
            <br />
            A IBRC agradece a sua participação na votação.
          </>
        }
        confirmText="Fechar"
        onConfirm={reiniciar}
        showCancel={false}
      />
    </div>
  );
}
