import { DomainError } from "../errors/DomainError";

export const VALIDADE_CHECKIN_SEGUNDOS = 60;

export class CodigoCheckin {
  public readonly idAssinatura: string;
  public readonly instanteEmSegundos: number;
  public readonly assinatura: string;

  private constructor(idAssinatura: string, instanteEmSegundos: number, assinatura: string) {
    if (!idAssinatura || idAssinatura.includes("~") || idAssinatura.includes(".")) {
      throw new DomainError("ID de assinatura inválido para código de check-in.", "CODIGO_CHECKIN_INVALIDO");
    }
    if (!Number.isInteger(instanteEmSegundos) || instanteEmSegundos < 0) {
      throw new DomainError("Instante em segundos inválido.", "CODIGO_CHECKIN_INVALIDO");
    }
    if (!assinatura || assinatura.includes("~") || assinatura.includes(".")) {
      throw new DomainError("Assinatura do código de check-in inválida.", "CODIGO_CHECKIN_INVALIDO");
    }

    this.idAssinatura = idAssinatura;
    this.instanteEmSegundos = instanteEmSegundos;
    this.assinatura = assinatura;
  }

  static criar(idAssinatura: string, instanteEmSegundos: number, assinatura: string): CodigoCheckin {
    return new CodigoCheckin(idAssinatura, instanteEmSegundos, assinatura);
  }

  static parse(codigoBruto: string): CodigoCheckin {
    const trimmed = codigoBruto.trim();
    const tilIndex = trimmed.indexOf("~");
    const pontoIndex = trimmed.lastIndexOf(".");

    if (tilIndex <= 0 || pontoIndex <= tilIndex + 1 || pontoIndex >= trimmed.length - 1) {
      throw new DomainError("Formato de código de check-in inválido.", "CODIGO_CHECKIN_INVALIDO");
    }

    const idAssinatura = trimmed.slice(0, tilIndex);
    const instanteStr = trimmed.slice(tilIndex + 1, pontoIndex);
    const assinatura = trimmed.slice(pontoIndex + 1);

    if (!/^\d+$/.test(instanteStr)) {
      throw new DomainError("Instante do código de check-in inválido.", "CODIGO_CHECKIN_INVALIDO");
    }

    const instanteEmSegundos = Number(instanteStr);
    return new CodigoCheckin(idAssinatura, instanteEmSegundos, assinatura);
  }

  payload(): string {
    return `${this.idAssinatura}~${this.instanteEmSegundos}`;
  }

  toString(): string {
    return `${this.idAssinatura}~${this.instanteEmSegundos}.${this.assinatura}`;
  }

  estaExpiradoEm(agoraEmSegundos: number): boolean {
    const decorrido = agoraEmSegundos - this.instanteEmSegundos;
    return decorrido < 0 || decorrido > VALIDADE_CHECKIN_SEGUNDOS;
  }
}
