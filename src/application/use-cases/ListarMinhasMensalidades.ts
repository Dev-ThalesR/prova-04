import { AssinaturaRepository, Relogio } from "@/domain/ports";
import { CalculadoraEncargos } from "@/domain/services/CalculadoraEncargos";

export interface MensalidadeDTO {
  numero: number;
  vencimentoISO: string;
  valorCentavos: number;
  situacao: "PENDENTE" | "PAGA";
  diasAtraso: number;
  encargosCentavos: number;
  valorTotalCentavos: number;
  dataPagamentoISO: string | null;
}

export interface AssinaturaAlunoDTO {
  id: string;
  planoCodigo: string;
  planoNome: string;
  status: string;
  diaVencimento: number;
  dataContratacaoISO: string;
  mensalidades: MensalidadeDTO[];
}

export class ListarMinhasMensalidades {
  private readonly calculadora = new CalculadoraEncargos();

  constructor(
    private readonly assinaturaRepo: AssinaturaRepository,
    private readonly relogio: Relogio
  ) {}

  async executar(usuarioId: string): Promise<AssinaturaAlunoDTO[]> {
    const agora = this.relogio.agora();
    const assinaturas = await this.assinaturaRepo.listarPorUsuario(usuarioId);

    return assinaturas.map((a) => ({
      id: a.id,
      planoCodigo: a.plano.codigo,
      planoNome: a.plano.nome,
      status: a.status,
      diaVencimento: a.diaVencimento.dia,
      dataContratacaoISO: a.dataContratacao.toISOString(),
      mensalidades: a.mensalidades.map((m) => {
        if (m.estaPaga()) {
          const encargos = m.encargosPagos?.centavos ?? 0;
          return {
            numero: m.numero,
            vencimentoISO: m.vencimento.toISOString(),
            valorCentavos: m.valor.centavos,
            situacao: m.situacao,
            diasAtraso: 0,
            encargosCentavos: encargos,
            valorTotalCentavos: m.valor.centavos + encargos,
            dataPagamentoISO: m.dataPagamento?.toISOString() ?? null,
          };
        }

        const calc = this.calculadora.calcular(m.valor, m.vencimento, agora);
        return {
          numero: m.numero,
          vencimentoISO: m.vencimento.toISOString(),
          valorCentavos: m.valor.centavos,
          situacao: m.situacao,
          diasAtraso: calc.diasAtraso,
          encargosCentavos: calc.encargos.centavos,
          valorTotalCentavos: calc.valorTotal.centavos,
          dataPagamentoISO: null,
        };
      }),
    }));
  }
}
