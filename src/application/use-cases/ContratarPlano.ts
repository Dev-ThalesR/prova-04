import { Assinatura } from "@/domain/entities/Assinatura";
import { obterPlanoPorCodigo } from "@/domain/entities/Plano";
import { DomainError } from "@/domain/errors/DomainError";
import { AssinaturaRepository, Relogio, UsuarioRepository } from "@/domain/ports";
import { AtestadoMedico } from "@/domain/value-objects/AtestadoMedico";
import { DiaVencimento } from "@/domain/value-objects/DiaVencimento";

export interface ContratarPlanoInput {
  usuarioId: string;
  codigoPlano: string;
  quantidadeParcelas: number;
  diaVencimento: number;
  dataEmissaoAtestado: Date;
}

export interface ContratarPlanoOutput {
  assinaturaId: string;
  plano: string;
  status: string;
  quantidadeParcelas: number;
}

export class ContratarPlano {
  constructor(
    private readonly assinaturaRepo: AssinaturaRepository,
    private readonly usuarioRepo: UsuarioRepository,
    private readonly relogio: Relogio,
    private readonly gerarId: () => string
  ) {}

  async executar(input: ContratarPlanoInput): Promise<ContratarPlanoOutput> {
    const usuario = await this.usuarioRepo.buscarPorId(input.usuarioId);
    if (!usuario) {
      throw new DomainError("Usuário não encontrado.", "USUARIO_NAO_ENCONTRADO");
    }
    if (usuario.papel !== "ALUNO") {
      throw new DomainError("Apenas alunos podem contratar planos.", "PAPEL_NAO_AUTORIZADO");
    }

    const plano = obterPlanoPorCodigo(input.codigoPlano);
    const diaVencimento = DiaVencimento.criar(input.diaVencimento);
    const atestado = AtestadoMedico.criar(input.dataEmissaoAtestado);
    const agora = this.relogio.agora();

    const assinatura = Assinatura.contratar({
      id: this.gerarId(),
      usuarioId: usuario.id,
      plano,
      quantidadeParcelas: input.quantidadeParcelas,
      diaVencimento,
      atestadoMedico: atestado,
      agora,
    });

    await this.assinaturaRepo.salvar(assinatura);

    return {
      assinaturaId: assinatura.id,
      plano: plano.codigo,
      status: assinatura.status,
      quantidadeParcelas: assinatura.mensalidades.length,
    };
  }
}
