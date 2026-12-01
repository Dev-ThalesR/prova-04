import { DomainError } from "@/domain/errors/DomainError";
import { AssinaturaRepository, Relogio } from "@/domain/ports";

export interface CancelarAssinaturaInput {
  usuarioId: string;
  assinaturaId: string;
}

export interface CancelarAssinaturaOutput {
  assinaturaId: string;
  status: string;
}

export class CancelarAssinatura {
  constructor(
    private readonly assinaturaRepo: AssinaturaRepository,
    private readonly relogio: Relogio
  ) {}

  async executar(input: CancelarAssinaturaInput): Promise<CancelarAssinaturaOutput> {
    const assinatura = await this.assinaturaRepo.buscarPorId(input.assinaturaId);
    if (!assinatura) {
      throw new DomainError("Assinatura não encontrada.", "ASSINATURA_NAO_ENCONTRADA");
    }
    if (assinatura.usuarioId !== input.usuarioId) {
      throw new DomainError("Você não tem permissão para cancelar esta assinatura.", "ACESSO_NEGADO");
    }

    assinatura.cancelar(this.relogio.agora());
    await this.assinaturaRepo.salvar(assinatura);

    return {
      assinaturaId: assinatura.id,
      status: assinatura.status,
    };
  }
}
