import { DomainError } from "../errors/DomainError";

export class CPF {
  private readonly _valor: string;

  private constructor(digitos: string) {
    this._valor = digitos;
  }

  static criar(cpfBruto: string): CPF {
    const digitos = cpfBruto.replace(/\D/g, "");
    if (!CPF.ehValido(digitos)) {
      throw new DomainError("CPF inválido.", "CPF_INVALIDO");
    }
    return new CPF(digitos);
  }

  static ehValido(digitos: string): boolean {
    if (digitos.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(digitos)) return false;

    const calcularDigito = (base: string, pesoInicial: number): number => {
      let soma = 0;
      for (let i = 0; i < base.length; i++) {
        soma += Number(base[i]) * (pesoInicial - i);
      }
      const resto = soma % 11;
      return resto < 2 ? 0 : 11 - resto;
    };

    const d1 = calcularDigito(digitos.slice(0, 9), 10);
    const d2 = calcularDigito(digitos.slice(0, 10), 11);

    return Number(digitos[9]) === d1 && Number(digitos[10]) === d2;
  }

  get valor(): string {
    return this._valor;
  }

  formatado(): string {
    return `${this._valor.slice(0, 3)}.${this._valor.slice(3, 6)}.${this._valor.slice(6, 9)}-${this._valor.slice(9, 11)}`;
  }

  equals(outro: CPF): boolean {
    return this._valor === outro._valor;
  }
}
