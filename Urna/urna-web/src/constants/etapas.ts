export interface Candidato {
  id: string;
  nome: string;
}

export interface Etapa {
  id: string;
  nome: string;
  minCandidatos: number;
  maxCandidatos: number;
  candidatos: Candidato[];
}

export const ETAPAS: Etapa[] = [
  {
    id: "diacono",
    nome: "Diácono",
    minCandidatos: 1,
    maxCandidatos: 5,
    candidatos: [
      { id: "diacono-alexandro", nome: "1.Alexandro" },
      { id: "diacono-ari", nome: "2.Ari" },
      { id: "diacono-cavalcante", nome: "3.Cavalcanti" },
      { id: "diacono-edvaldo", nome: "4.Edvaldo" },
      { id: "diacono-phillip-thercio", nome: "5.Phillip Tércio" },
    ],
  },
  {
    id: "tesoureiro-secretario-financas",
    nome: "Tesoureiro / Secretário de Finanças",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [
      { id: "tesoureiro-secretario-financas-alexandro", nome: "1.Alexandro" },
      { id: "tesoureiro-secretario-financas-isaac", nome: "2.Isaac" },
      { id: "tesoureiro-secretario-financas-renato", nome: "3.Renato" },
    ],
  },
  {
    id: "superintendente",
    nome: "Superintendente da EBD",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [
      { id: "superintendente-phillip-thercio", nome: "1.Phillip Tércio" },
    ],
  },
  {
    id: "secretario-ebd",
    nome: "Secretário Geral da EBD",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [{ id: "secretario-ebd-naum", nome: "1.Naum Vitor" }],
  },
  {
    id: "secretaria",
    nome: "Secretária",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [
      { id: "secretaria-giovanna", nome: "1.Giovanna" },
      { id: "secretaria-marcia", nome: "2.Marcia" },
      { id: "secretaria-priscilla", nome: "3.Priscilla Schilder" },
    ],
  },
  {
    id: "comissao-exames-contas",
    nome: "Comissão de Contas",
    minCandidatos: 1,
    maxCandidatos: 4,
    candidatos: [
      { id: "comissao-exames-contas-ariadna", nome: "1.Ariadna" },
      { id: "comissao-exames-contas-rogerio", nome: "2.Rogério" },
      { id: "comissao-exames-contas-rosa", nome: "3.Rosa" },
      { id: "comissao-exames-contas-sonia", nome: "4.Sônia" },
    ],
  },
];
