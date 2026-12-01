import { DomainError } from "@/domain/errors/DomainError";
import { Assinador, AssinaturaRepository, Relogio } from "@/domain/ports";
import { CodigoCheckin, VALIDADE_CHECKIN_SEGUNDOS } from "@/domain/value-objects/CodigoCheckin";

export interface GerarCodigoCheckinInput {
  usuarioId: string;
  assinaturaId: string;
}

export interface GerarCodigoCheckinOutput {
  codigo: string;
  emitidoEmSegundos: number;
  expiraEmSegundos: number;
  validadeSegundos: number;
}

export class GerarCodigoCheckin {
  constructor(
    private readonly assinaturaRepo: AssinaturaRepository,
    private readonly relogio: Relogio,
    private readonly assinador: Assinador
  ) {}

  async executar(input: GerarCodigoCheckinInput): Promise<GerarCodigoCheckinOutput> {
    const assinatura = await this.assinaturaRepo.buscarPorId(input.assinaturaId);
    if (!assinatura) {
      throw new DomainError("Assinatura não encontrada.", "ASSINATURA_NAO_ENCONTRADA");
    }
    if (assinatura.usuarioId !== input.usuarioId) {
      throw new DomainError("Você não tem permissão para gerar check-in nesta assinatura.", "ACESSO_NEGADO");
    }
    if (!assinatura.podeFazerCheckin()) {
      throw new DomainError(
        `Check-in bloqueado: assinatura está ${assinatura.status}.`,
        "CHECKIN_BLOQUEADO"
      );
    }

    const instanteEmSegundos = Math.floor(this.relogio.agora().getTime() / 1000);
    const payload = `${assinatura.id}~${instanteEmSegundos}`;
    const sig = this.assinador.assinar(payload);
    const codigo = CodigoCheckin.criar(assinatura.id, instanteEmSegundos, sig);

    return {
      codigo: codigo.toString(),
      emitidoEmSegundos: instanteEmSegundos,
      expiraEmSegundos: instanteEmSegundos + VALIDADE_CHECKIN_SEGUNDOS,
      validadeSegundos: VALIDADE_CHECKIN_SEGUNDOS,
    };
  }
}
