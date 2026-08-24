import Image from "next/image";
import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Voto registrado | Urna IBRC",
  description: "Confirmação de conclusão da votação da IBRC.",
};

export default function Agradecimento() {
  return (
    <main className="min-h-[100svh] bg-secondary px-4 py-6 sm:px-6 sm:py-10 md:px-8 flex items-center justify-center">
      <section className="w-full max-w-xl rounded-[2rem] bg-primary px-5 py-8 text-center text-white shadow-2xl sm:px-10 sm:py-12 md:px-14 md:py-14">
        <div className="mx-auto flex w-20 items-center justify-center sm:w-24">
          <Image
            src="/ico/ibrc.ico"
            alt="Logo IBRC"
            width={160}
            height={160}
            className="h-auto w-full drop-shadow-lg"
            priority
          />
        </div>

        <div className="mx-auto mt-7 flex h-20 w-20 items-center justify-center rounded-full bg-secondary/15 text-secondary sm:mt-9 sm:h-24 sm:w-24">
          <CheckCircle2 className="h-12 w-12 sm:h-14 sm:w-14" strokeWidth={1.8} />
        </div>

        <h1 className="mt-7 text-3xl font-bold leading-tight text-secondary sm:mt-8 sm:text-4xl md:text-5xl">
          Voto registrado com sucesso!
        </h1>

        <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed text-white/90 sm:text-xl">
          A IBRC agradece a sua participação na votação.
        </p>

        <div className="mx-auto mt-8 max-w-md rounded-2xl border border-secondary/30 bg-white/5 px-5 py-4 text-sm leading-relaxed text-white/75 sm:px-6 sm:text-base">
          Sua participação é muito importante para a nossa comunidade.
        </div>

        <p className="mt-8 text-sm text-secondary/90 sm:text-base">
          Você já pode fechar esta página.
        </p>
      </section>
    </main>
  );
}
