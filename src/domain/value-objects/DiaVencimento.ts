import { DomainError } from "../errors/DomainError";

export class DiaVencimento {
  private readonly _dia: number;

  private constructor(dia: number) {
    if (!Number.isInteger(dia) || dia < 1 || dia > 28) {
      throw new DomainError("Dia de vencimento deve ser um inteiro entre 1 e 28.", "DIA_VENCIMENTO_INVALIDO");
    }
    this._dia = dia;
  }

  static criar(dia: number): DiaVencimento {
    return new DiaVencimento(dia);
  }

  get dia(): number {
    return this._dia;
  }

  gerarVencimentos(dataContratacao: Date, quantidadeParcelas: number): Date[] {
    if (!Number.isInteger(quantidadeParcelas) || quantidadeParcelas < 1 || quantidadeParcelas > 12) {
      throw new DomainError("Quantidade de parcelas deve ser entre 1 e 12.", "PARCELAS_INVALIDAS");
    }

    const anoBase = dataContratacao.getUTCFullYear();
    const mesBase = dataContratacao.getUTCMonth();
    const diaContratacao = dataContratacao.getUTCDate();

    // Se o dia de vencimento ainda não passou no mês da contratação, a 1ª parcela vence neste mês;
    // caso contrário, começa no mês seguinte.
    const deslocamentoInicial = this._dia >= diaContratacao ? 0 : 1;

    const vencimentos: Date[] = [];
    for (let i = 0; i < quantidadeParcelas; i++) {
      const data = new Date(Date.UTC(anoBase, mesBase + deslocamentoInicial + i, this._dia, 23, 59, 59, 999));
      vencimentos.push(data);
    }

    return vencimentos;
  }
}
