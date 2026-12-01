import { DomainError } from "../errors/DomainError";

const MS_POR_DIA = 86_400_000;
export const VALIDADE_ATESTADO_DIAS = 90;

export function diferencaDiasCalendarioUTC(inicio: Date, fim: Date): number {
  const inicioUTC = Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), inicio.getUTCDate());
  const fimUTC = Date.UTC(fim.getUTCFullYear(), fim.getUTCMonth(), fim.getUTCDate());
  return Math.floor((fimUTC - inicioUTC) / MS_POR_DIA);
}

export class AtestadoMedico {
  private readonly _dataEmissao: Date;

  private constructor(dataEmissao: Date) {
    if (Number.isNaN(dataEmissao.getTime())) {
      throw new DomainError("Data de emissão do atestado médico inválida.", "ATESTADO_INVALIDO");
    }
    this._dataEmissao = new Date(dataEmissao.getTime());
  }

  static criar(dataEmissao: Date): AtestadoMedico {
    return new AtestadoMedico(dataEmissao);
  }

  get dataEmissao(): Date {
    return new Date(this._dataEmissao.getTime());
  }

  estaValidoEm(agora: Date): boolean {
    const dias = diferencaDiasCalendarioUTC(this._dataEmissao, agora);
    return dias >= 0 && dias <= VALIDADE_ATESTADO_DIAS;
  }
}
