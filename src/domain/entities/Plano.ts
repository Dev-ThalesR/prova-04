import { DomainError } from "../errors/DomainError";
import { Dinheiro } from "../value-objects/Dinheiro";

export type TipoPlano = "BASICO" | "PLUS";

export interface Plano {
  readonly codigo: TipoPlano;
  readonly nome: string;
  readonly descricao: string;
  readonly valorMensal: Dinheiro;
}

export const CATALOGO_PLANOS: Record<TipoPlano, Plano> = {
  BASICO: {
    codigo: "BASICO",
    nome: "Plano Básico",
    descricao: "Acesso completo à musculação e área de cardio no campus.",
    valorMensal: Dinheiro.deReais(100),
  },
  PLUS: {
    codigo: "PLUS",
    nome: "Plano Plus",
    descricao: "Musculação, cardio, aulas coletivas e avaliação física mensal.",
    valorMensal: Dinheiro.deReais(150),
  },
};

export function obterPlanoPorCodigo(codigo: string): Plano {
  if (codigo === "BASICO" || codigo === "PLUS") {
    return CATALOGO_PLANOS[codigo];
  }
  throw new DomainError(`Plano desconhecido: ${codigo}`, "PLANO_INVALIDO");
}
