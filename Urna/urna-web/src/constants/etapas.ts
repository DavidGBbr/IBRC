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
      { id: "diacono-cavalcante", nome: "3.Cavalcante" },
      { id: "diacono-edvaldo", nome: "4.Edvaldo" },
      { id: "diacono-phillip-thercio", nome: "5.Phillip Thércio" },
    ],
  },
  {
    id: "tesoureiro",
    nome: "Tesoureiro",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [{ id: "tesoureiro-alexandro", nome: "1.Alexandro" }],
  },
  {
    id: "secretario-financas",
    nome: "Secretário de Finanças",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [{ id: "secretario-financas-marvin", nome: "1.Marvin" }],
  },
  {
    id: "secretaria",
    nome: "Secretaria",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [
      { id: "secretaria-priscilla", nome: "1.Priscilla" },
      { id: "secretaria-yngrid", nome: "2.Yngrid" },
    ],
  },
  {
    id: "superintendente",
    nome: "Superintendente",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [
      { id: "superintendente-phillip-thercio", nome: "1.Phillip Thércio" },
    ],
  },
  {
    id: "secretario-ebd",
    nome: "Secretário da EBD",
    minCandidatos: 1,
    maxCandidatos: 1,
    candidatos: [{ id: "secretario-ebd-naum", nome: "1.Naum" }],
  },
  {
    id: "comissao-exames-contas",
    nome: "Comissão de Exames de Contas",
    minCandidatos: 1,
    maxCandidatos: 4,
    candidatos: [
      { id: "comissao-exames-contas-ariadna", nome: "1.Ariadna" },
      { id: "comissao-exames-contas-elisangela", nome: "2.Elisangela" },
      { id: "comissao-exames-contas-france", nome: "3.France" },
      { id: "comissao-exames-contas-sonia", nome: "4.Sônia" },
    ],
  },
];
