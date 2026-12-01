import { DomainError } from "../errors/DomainError";
import { Dinheiro } from "../value-objects/Dinheiro";
import { diferencaDiasCalendarioUTC } from "../value-objects/AtestadoMedico";

export type SituacaoMensalidade = "PENDENTE" | "PAGA";

export class Mensalidade {
  public readonly numero: number;
  public readonly vencimento: Date;
  public readonly valor: Dinheiro;
  private _situacao: SituacaoMensalidade;
  private _dataPagamento: Date | null;
  private _encargosPagos: Dinheiro | null;

  constructor(params: {
    numero: number;
    vencimento: Date;
    valor: Dinheiro;
    situacao?: SituacaoMensalidade;
    dataPagamento?: Date | null;
    encargosPagos?: Dinheiro | null;
  }) {
    if (!Number.isInteger(params.numero) || params.numero < 1 || params.numero > 12) {
      throw new DomainError("Número da mensalidade deve ser entre 1 e 12.", "MENSALIDADE_INVALIDA");
    }
    this.numero = params.numero;
    this.vencimento = new Date(params.vencimento.getTime());
    this.valor = params.valor;
    this._situacao = params.situacao ?? "PENDENTE";
    this._dataPagamento = params.dataPagamento ? new Date(params.dataPagamento.getTime()) : null;
    this._encargosPagos = params.encargosPagos ?? null;
  }

  get situacao(): SituacaoMensalidade {
    return this._situacao;
  }

  get dataPagamento(): Date | null {
    return this._dataPagamento ? new Date(this._dataPagamento.getTime()) : null;
  }

  get encargosPagos(): Dinheiro | null {
    return this._encargosPagos;
  }

  estaPaga(): boolean {
    return this._situacao === "PAGA";
  }

  diasEmAtrasoEm(agora: Date): number {
    if (this.estaPaga()) return 0;
    const diff = diferencaDiasCalendarioUTC(this.vencimento, agora);
    return diff > 0 ? diff : 0;
  }

  estaVencidaEm(agora: Date): boolean {
    return this.diasEmAtrasoEm(agora) > 0;
  }

  marcarComoPaga(dataPagamento: Date, encargos: Dinheiro): void {
    if (this.estaPaga()) {
      throw new DomainError(`Mensalidade ${this.numero} já foi paga.`, "PARCELA_JA_PAGA");
    }
    this._situacao = "PAGA";
    this._dataPagamento = new Date(dataPagamento.getTime());
    this._encargosPagos = encargos;
  }
}
