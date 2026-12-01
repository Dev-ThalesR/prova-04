import { DomainError } from "../errors/DomainError";
import { AtestadoMedico } from "../value-objects/AtestadoMedico";
import { DiaVencimento } from "../value-objects/DiaVencimento";
import { Dinheiro } from "../value-objects/Dinheiro";
import { CalculadoraEncargos } from "../services/CalculadoraEncargos";
import { Mensalidade } from "./Mensalidade";
import { Plano } from "./Plano";

export type StatusAssinatura = "ATIVA" | "SUSPENSA" | "CANCELADA";

export const DIAS_ATRASO_PARA_SUSPENSAO = 10;

export interface ResultadoPagamento {
  numeroParcela: number;
  valorOriginal: Dinheiro;
  encargos: Dinheiro;
  valorTotalPago: Dinheiro;
  reativada: boolean;
}

export class Assinatura {
  public readonly id: string;
  public readonly usuarioId: string;
  public readonly plano: Plano;
  public readonly diaVencimento: DiaVencimento;
  public readonly atestadoMedico: AtestadoMedico;
  public readonly dataContratacao: Date;
  private _status: StatusAssinatura;
  private readonly _mensalidades: Mensalidade[];

  private constructor(params: {
    id: string;
    usuarioId: string;
    plano: Plano;
    diaVencimento: DiaVencimento;
    atestadoMedico: AtestadoMedico;
    dataContratacao: Date;
    status: StatusAssinatura;
    mensalidades: Mensalidade[];
  }) {
    this.id = params.id;
    this.usuarioId = params.usuarioId;
    this.plano = params.plano;
    this.diaVencimento = params.diaVencimento;
    this.atestadoMedico = params.atestadoMedico;
    this.dataContratacao = new Date(params.dataContratacao.getTime());
    this._status = params.status;
    this._mensalidades = params.mensalidades;
  }

  static contratar(params: {
    id: string;
    usuarioId: string;
    plano: Plano;
    quantidadeParcelas: number;
    diaVencimento: DiaVencimento;
    atestadoMedico: AtestadoMedico;
    agora: Date;
  }): Assinatura {
    if (!params.atestadoMedico.estaValidoEm(params.agora)) {
      throw new DomainError(
        "Atestado médico inválido ou expirado (validade de 90 dias).",
        "ATESTADO_EXPIRADO"
      );
    }

    const vencimentos = params.diaVencimento.gerarVencimentos(
      params.agora,
      params.quantidadeParcelas
    );

    const mensalidades = vencimentos.map(
      (vencimento, index) =>
        new Mensalidade({
          numero: index + 1,
          vencimento,
          valor: params.plano.valorMensal,
        })
    );

    return new Assinatura({
      id: params.id,
      usuarioId: params.usuarioId,
      plano: params.plano,
      diaVencimento: params.diaVencimento,
      atestadoMedico: params.atestadoMedico,
      dataContratacao: params.agora,
      status: "ATIVA",
      mensalidades,
    });
  }

  static reconstituir(params: {
    id: string;
    usuarioId: string;
    plano: Plano;
    diaVencimento: DiaVencimento;
    atestadoMedico: AtestadoMedico;
    dataContratacao: Date;
    status: StatusAssinatura;
    mensalidades: Mensalidade[];
  }): Assinatura {
    return new Assinatura(params);
  }

  get status(): StatusAssinatura {
    return this._status;
  }

  get mensalidades(): readonly Mensalidade[] {
    return this._mensalidades;
  }

  pagarMensalidade(
    numeroParcela: number,
    agora: Date,
    calculadora: CalculadoraEncargos
  ): ResultadoPagamento {
    this.garantirNaoCancelada();

    const parcela = this._mensalidades.find((m) => m.numero === numeroParcela);
    if (!parcela) {
      throw new DomainError(`Mensalidade ${numeroParcela} não encontrada.`, "PARCELA_NAO_ENCONTRADA");
    }

    if (parcela.estaPaga()) {
      throw new DomainError(`Mensalidade ${numeroParcela} já foi paga.`, "PARCELA_JA_PAGA");
    }

    const existeAnteriorPendente = this._mensalidades.some(
      (m) => m.numero < numeroParcela && !m.estaPaga()
    );
    if (existeAnteriorPendente) {
      throw new DomainError(
        `A parcela ${numeroParcela} só pode ser paga após a quitação das parcelas anteriores.`,
        "PARCELA_ANTERIOR_PENDENTE"
      );
    }

    const calculo = calculadora.calcular(parcela.valor, parcela.vencimento, agora);
    parcela.marcarComoPaga(agora, calculo.encargos);

    let reativada = false;
    if (this._status === "SUSPENSA" && !this.possuiMensalidadeVencidaEm(agora)) {
      this._status = "ATIVA";
      reativada = true;
    }

    return {
      numeroParcela: parcela.numero,
      valorOriginal: parcela.valor,
      encargos: calculo.encargos,
      valorTotalPago: calculo.valorTotal,
      reativada,
    };
  }

  suspenderSeInadimplente(agora: Date): boolean {
    if (this._status === "CANCELADA") {
      return false;
    }

    const possuiInadimplenciaGrave = this._mensalidades.some(
      (m) => m.diasEmAtrasoEm(agora) > DIAS_ATRASO_PARA_SUSPENSAO
    );

    if (possuiInadimplenciaGrave && this._status === "ATIVA") {
      this._status = "SUSPENSA";
      return true;
    }

    return false;
  }

  cancelar(agora: Date): void {
    this.garantirNaoCancelada();

    if (this.possuiMensalidadeVencidaEm(agora)) {
      throw new DomainError(
        "Não é possível cancelar assinatura com mensalidade em atraso.",
        "CANCELAMENTO_COM_ATRASO"
      );
    }

    this._status = "CANCELADA";
  }

  podeFazerCheckin(): boolean {
    return this._status === "ATIVA";
  }

  possuiMensalidadeVencidaEm(agora: Date): boolean {
    return this._mensalidades.some((m) => m.estaVencidaEm(agora));
  }

  private garantirNaoCancelada(): void {
    if (this._status === "CANCELADA") {
      throw new DomainError(
        "Assinatura cancelada é imutável e não permite alterações.",
        "ASSINATURA_CANCELADA"
      );
    }
  }
}
