import { DomainError } from "@/domain/errors/DomainError";
import { AssinaturaRepository, Relogio, UsuarioRepository } from "@/domain/ports";

export interface SuspenderInadimplentesInput {
  recepcionistaId: string;
}

export interface SuspenderInadimplentesOutput {
  totalAvaliadas: number;
  totalSuspensas: number;
  assinaturasSuspensasIds: string[];
}

export class SuspenderInadimplentes {
  constructor(
    private readonly assinaturaRepo: AssinaturaRepository,
    private readonly usuarioRepo: UsuarioRepository,
    private readonly relogio: Relogio
  ) {}

  async executar(input: SuspenderInadimplentesInput): Promise<SuspenderInadimplentesOutput> {
    const recepcionista = await this.usuarioRepo.buscarPorId(input.recepcionistaId);
    if (!recepcionista || recepcionista.papel !== "RECEPCIONISTA") {
      throw new DomainError("Apenas recepcionistas podem suspender inadimplentes.", "PAPEL_NAO_AUTORIZADO");
    }

    const agora = this.relogio.agora();
    const todas = await this.assinaturaRepo.listarTodas();
    const suspensasIds: string[] = [];

    for (const assinatura of todas) {
      if (assinatura.suspenderSeInadimplente(agora)) {
        await this.assinaturaRepo.salvar(assinatura);
        suspensasIds.push(assinatura.id);
      }
    }

    return {
      totalAvaliadas: todas.length,
      totalSuspensas: suspensasIds.length,
      assinaturasSuspensasIds: suspensasIds,
    };
  }
}
