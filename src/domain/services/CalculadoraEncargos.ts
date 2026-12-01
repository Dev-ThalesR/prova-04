import { Dinheiro } from "../value-objects/Dinheiro";
import { diferencaDiasCalendarioUTC } from "../value-objects/AtestadoMedico";

export interface ResultadoEncargos {
  diasAtraso: number;
  multa: Dinheiro;
  juros: Dinheiro;
  encargos: Dinheiro;
  valorTotal: Dinheiro;
}

export class CalculadoraEncargos {
  private static readonly PERCENTUAL_MULTA = 2;
  private static readonly PERCENTUAL_JUROS_DIA = 0.5;
  private static readonly TETO_PERCENTUAL = 10;

  calcular(valorMensalidade: Dinheiro, vencimento: Date, dataPagamento: Date): ResultadoEncargos {
    const diasAtraso = diferencaDiasCalendarioUTC(vencimento, dataPagamento);

    if (diasAtraso <= 0) {
      const zero = Dinheiro.zero();
      return {
        diasAtraso: 0,
        multa: zero,
        juros: zero,
        encargos: zero,
        valorTotal: valorMensalidade,
      };
    }

    const multa = valorMensalidade.percentual(CalculadoraEncargos.PERCENTUAL_MULTA);
    const juros = valorMensalidade.percentual(CalculadoraEncargos.PERCENTUAL_JUROS_DIA * diasAtraso);
    const teto = valorMensalidade.percentual(CalculadoraEncargos.TETO_PERCENTUAL);

    const encargos = multa.somar(juros).min(teto);
    const valorTotal = valorMensalidade.somar(encargos);

    return {
      diasAtraso,
      multa,
      juros,
      encargos,
      valorTotal,
    };
  }
}
