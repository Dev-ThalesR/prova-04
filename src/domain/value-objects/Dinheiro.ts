import { DomainError } from "../errors/DomainError";

export class Dinheiro {
  private readonly _centavos: number;

  private constructor(centavos: number) {
    if (!Number.isInteger(centavos) || centavos < 0) {
      throw new DomainError("Valor monetário deve ser um inteiro não negativo em centavos.", "DINHEIRO_INVALIDO");
    }
    this._centavos = centavos;
  }

  static deCentavos(centavos: number): Dinheiro {
    return new Dinheiro(centavos);
  }

  static deReais(reais: number): Dinheiro {
    if (!Number.isFinite(reais) || reais < 0) {
      throw new DomainError("Valor em reais deve ser um número finito não negativo.", "DINHEIRO_INVALIDO");
    }
    return new Dinheiro(Math.round(reais * 100));
  }

  static zero(): Dinheiro {
    return new Dinheiro(0);
  }

  get centavos(): number {
    return this._centavos;
  }

  get reais(): number {
    return this._centavos / 100;
  }

  somar(outro: Dinheiro): Dinheiro {
    return new Dinheiro(this._centavos + outro._centavos);
  }

  percentual(taxaPercentual: number): Dinheiro {
    if (!Number.isFinite(taxaPercentual) || taxaPercentual < 0) {
      throw new DomainError("Taxa percentual inválida.", "TAXA_INVALIDA");
    }
    return new Dinheiro(Math.round(this._centavos * (taxaPercentual / 100)));
  }

  min(outro: Dinheiro): Dinheiro {
    return this._centavos <= outro._centavos ? this : outro;
  }

  ehZero(): boolean {
    return this._centavos === 0;
  }

  equals(outro: Dinheiro): boolean {
    return this._centavos === outro._centavos;
  }

  formatarBRL(): string {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(this.reais);
  }
}
