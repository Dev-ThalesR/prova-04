import { DomainError } from "@/domain/errors/DomainError";
import { AssinaturaRepository, Notificador, Relogio } from "@/domain/ports";
import { CalculadoraEncargos } from "@/domain/services/CalculadoraEncargos";

export interface PagarMensalidadeInput {
  usuarioId: string;
  assinaturaId: string;
  numeroParcela: number;
}

export interface PagarMensalidadeOutput {
  assinaturaId: string;
  numeroParcela: number;
  valorOriginalCentavos: number;
  encargosCentavos: number;
  valorTotalPagoCentavos: number;
  statusAssinatura: string;
  reativada: boolean;
}

export class PagarMensalidade {
  private readonly calculadora = new CalculadoraEncargos();

  constructor(
    private readonly assinaturaRepo: AssinaturaRepository,
    private readonly relogio: Relogio,
    private readonly notificador: Notificador
  ) {}

  async executar(input: PagarMensalidadeInput): Promise<PagarMensalidadeOutput> {
    const assinatura = await this.assinaturaRepo.buscarPorId(input.assinaturaId);
    if (!assinatura) {
      throw new DomainError("Assinatura não encontrada.", "ASSINATURA_NAO_ENCONTRADA");
    }
    if (assinatura.usuarioId !== input.usuarioId) {
      throw new DomainError("Você não tem permissão para pagar esta assinatura.", "ACESSO_NEGADO");
    }

    const agora = this.relogio.agora();
    const resultado = assinatura.pagarMensalidade(input.numeroParcela, agora, this.calculadora);

    await this.assinaturaRepo.salvar(assinatura);

    const msgBase = `Pagamento da mensalidade ${resultado.numeroParcela} (${resultado.valorTotalPago.formatarBRL()}) confirmado.`;
    const msgCompleta = resultado.reativada
      ? `${msgBase} Sua assinatura foi reativada!`
      : msgBase;

    await this.notificador.notificar(assinatura.usuarioId, msgCompleta);

    return {
      assinaturaId: assinatura.id,
      numeroParcela: resultado.numeroParcela,
      valorOriginalCentavos: resultado.valorOriginal.centavos,
      encargosCentavos: resultado.encargos.centavos,
      valorTotalPagoCentavos: resultado.valorTotalPago.centavos,
      statusAssinatura: assinatura.status,
      reativada: resultado.reativada,
    };
  }
}
