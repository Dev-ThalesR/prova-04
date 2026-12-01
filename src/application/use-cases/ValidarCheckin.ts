import { DomainError } from "@/domain/errors/DomainError";
import { Assinador, AssinaturaRepository, Relogio, UsuarioRepository } from "@/domain/ports";
import { CodigoCheckin } from "@/domain/value-objects/CodigoCheckin";

export interface ValidarCheckinInput {
  recepcionistaId: string;
  codigoBruto: string;
}

export interface ValidarCheckinOutput {
  valido: boolean;
  motivo: string;
  assinaturaId?: string;
  alunoNome?: string;
  plano?: string;
}

export class ValidarCheckin {
  constructor(
    private readonly assinaturaRepo: AssinaturaRepository,
    private readonly usuarioRepo: UsuarioRepository,
    private readonly relogio: Relogio,
    private readonly assinador: Assinador
  ) {}

  async executar(input: ValidarCheckinInput): Promise<ValidarCheckinOutput> {
    const recepcionista = await this.usuarioRepo.buscarPorId(input.recepcionistaId);
    if (!recepcionista || recepcionista.papel !== "RECEPCIONISTA") {
      throw new DomainError("Apenas recepcionistas podem validar check-in.", "PAPEL_NAO_AUTORIZADO");
    }

    let codigo: CodigoCheckin;
    try {
      codigo = CodigoCheckin.parse(input.codigoBruto);
    } catch {
      return { valido: false, motivo: "Formato de código inválido." };
    }

    const assinaturaValida = this.assinador.verificar(codigo.payload(), codigo.assinatura);
    if (!assinaturaValida) {
      return { valido: false, motivo: "Assinatura criptográfica do código inválida." };
    }

    const agoraEmSegundos = Math.floor(this.relogio.agora().getTime() / 1000);
    if (codigo.estaExpiradoEm(agoraEmSegundos)) {
      return {
        valido: false,
        motivo: "Código de check-in expirado (validade de 60 segundos).",
        assinaturaId: codigo.idAssinatura,
      };
    }

    const assinatura = await this.assinaturaRepo.buscarPorId(codigo.idAssinatura);
    if (!assinatura) {
      return { valido: false, motivo: "Assinatura não encontrada." };
    }

    if (!assinatura.podeFazerCheckin()) {
      return {
        valido: false,
        motivo: `Entrada negada: assinatura com status ${assinatura.status}.`,
        assinaturaId: assinatura.id,
      };
    }

    const aluno = await this.usuarioRepo.buscarPorId(assinatura.usuarioId);

    return {
      valido: true,
      motivo: "Check-in liberado!",
      assinaturaId: assinatura.id,
      alunoNome: aluno?.nome ?? "Aluno",
      plano: assinatura.plano.nome,
    };
  }
}
