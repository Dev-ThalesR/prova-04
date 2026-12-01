import { CPF } from "../value-objects/CPF";

export type PapelUsuario = "ALUNO" | "RECEPCIONISTA";

export class Usuario {
  public readonly id: string;
  public readonly nome: string;
  public readonly cpf: CPF;
  public readonly papel: PapelUsuario;

  constructor(params: { id: string; nome: string; cpf: CPF; papel: PapelUsuario }) {
    this.id = params.id;
    this.nome = params.nome;
    this.cpf = params.cpf;
    this.papel = params.papel;
  }
}
