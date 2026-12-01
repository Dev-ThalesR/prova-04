import { describe, it, expect } from "vitest";
import { CalculadoraEncargos } from "@/domain/services/CalculadoraEncargos";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";

describe("CalculadoraEncargos", () => {
  const calc = new CalculadoraEncargos();
  const valor = Dinheiro.deReais(100);
  const vencimento = new Date("2026-05-10T23:59:59.999Z");

  it("não cobra encargos sem atraso", () => {
    const resNoDia = calc.calcular(valor, vencimento, new Date("2026-05-10T10:00:00Z"));
    expect(resNoDia.diasAtraso).toBe(0);
    expect(resNoDia.encargos.centavos).toBe(0);
    expect(resNoDia.valorTotal.centavos).toBe(10000);

    const resAntes = calc.calcular(valor, vencimento, new Date("2026-05-05T10:00:00Z"));
    expect(resAntes.encargos.centavos).toBe(0);
  });

  it("cobra multa de 2% + juros de 0,5% ao dia de atraso", () => {
    // 4 dias de atraso: 2% + (4 * 0.5%) = 4% -> R$ 4,00
    const res = calc.calcular(valor, vencimento, new Date("2026-05-14T10:00:00Z"));
    expect(res.diasAtraso).toBe(4);
    expect(res.multa.centavos).toBe(200);
    expect(res.juros.centavos).toBe(200);
    expect(res.encargos.centavos).toBe(400);
    expect(res.valorTotal.centavos).toBe(10400);
  });

  it("limita os encargos ao teto de 10% do valor da mensalidade", () => {
    // 30 dias de atraso: 2% + 15% = 17%, limitado a 10% -> R$ 10,00
    const res = calc.calcular(valor, vencimento, new Date("2026-06-09T10:00:00Z"));
    expect(res.diasAtraso).toBe(30);
    expect(res.encargos.centavos).toBe(1000);
    expect(res.valorTotal.centavos).toBe(11000);
  });
});
