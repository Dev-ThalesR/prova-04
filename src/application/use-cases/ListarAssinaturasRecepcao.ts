import { DomainError } from "@/domain/errors/DomainError";
import { AssinaturaRepository, Relogio, UsuarioRepository } from "@/domain/ports";

export interface AssinaturaRecepcaoDTO {
  id: string;
  alunoId: string;
  alunoNome: string;
  alunoCpf: string;
  planoNome: string;
  status: string;
  parcelasPagas: number;
  totalParcelas: number;
  maiorAtrasoDias: number;
}

export class ListarAssinaturasRecepcao {
  constructor(
    private readonly assinaturaRepo: AssinaturaRepository,
    private readonly usuarioRepo: UsuarioRepository,
    private readonly relogio: Relogio
  ) {}

  async executar(recepcionistaId: string): Promise<AssinaturaRecepcaoDTO[]> {
    const recepcionista = await this.usuarioRepo.buscarPorId(recepcionistaId);
    if (!recepcionista || recepcionista.papel !== "RECEPCIONISTA") {
      throw new DomainError("Apenas recepcionistas podem listar todas as assinaturas.", "PAPEL_NAO_AUTORIZADO");
    }

    const agora = this.relogio.agora();
    const todas = await this.assinaturaRepo.listarTodas();
    const resultado: AssinaturaRecepcaoDTO[] = [];

    for (const a of todas) {
      const aluno = await this.usuarioRepo.buscarPorId(a.usuarioId);
      const parcelasPagas = a.mensalidades.filter((m) => m.estaPaga()).length;
      const maiorAtrasoDias = a.mensalidades.reduce(
        (max, m) => Math.max(max, m.diasEmAtrasoEm(agora)),
        0
      );

      resultado.push({
        id: a.id,
        alunoId: a.usuarioId,
        alunoNome: aluno?.nome ?? "Desconhecido",
        alunoCpf: aluno?.cpf.formatado() ?? "-",
        planoNome: a.plano.nome,
        status: a.status,
        parcelasPagas,
        totalParcelas: a.mensalidades.length,
        maiorAtrasoDias,
      });
    }

    return resultado;
  }
}
