import { describe, it, expect } from "vitest";
import { Assinatura } from "@/domain/entities/Assinatura";
import { CATALOGO_PLANOS } from "@/domain/entities/Plano";
import { CalculadoraEncargos } from "@/domain/services/CalculadoraEncargos";
import { AtestadoMedico } from "@/domain/value-objects/AtestadoMedico";
import { DiaVencimento } from "@/domain/value-objects/DiaVencimento";
import { DomainError } from "@/domain/errors/DomainError";

describe("Aggregate Root: Assinatura", () => {
  const calc = new CalculadoraEncargos();
  const agora = new Date("2026-01-05T12:00:00Z");

  function criarAssinaturaPadrao(parcelas = 3, dataContratacao = agora) {
    return Assinatura.contratar({
      id: "ass-1",
      usuarioId: "user-1",
      plano: CATALOGO_PLANOS.BASICO,
      quantidadeParcelas: parcelas,
      diaVencimento: DiaVencimento.criar(10),
      atestadoMedico: AtestadoMedico.criar(new Date(dataContratacao.getTime() - 10 * 86_400_000)),
      agora: dataContratacao,
    });
  }

  it("gera de 1 a 12 mensalidades na contratação com status ATIVA", () => {
    const assinatura = criarAssinaturaPadrao(12);
    expect(assinatura.status).toBe("ATIVA");
    expect(assinatura.mensalidades).toHaveLength(12);
    expect(assinatura.mensalidades[0].numero).toBe(1);
    expect(assinatura.mensalidades[11].numero).toBe(12);
  });

  it("recusa contratação com atestado médico vencido (> 90 dias)", () => {
    expect(() =>
      Assinatura.contratar({
        id: "ass-exp",
        usuarioId: "user-1",
        plano: CATALOGO_PLANOS.PLUS,
        quantidadeParcelas: 3,
        diaVencimento: DiaVencimento.criar(10),
        atestadoMedico: AtestadoMedico.criar(new Date("2025-09-01T12:00:00Z")),
        agora,
      })
    ).toThrow(DomainError);
  });

  it("impede pagar parcela N se anteriores estiverem pendentes e impede pagamento duplicado", () => {
    const assinatura = criarAssinaturaPadrao(3);

    expect(() => assinatura.pagarMensalidade(2, agora, calc)).toThrow(DomainError);

    const res = assinatura.pagarMensalidade(1, agora, calc);
    expect(res.valorTotalPago.centavos).toBe(10000);

    expect(() => assinatura.pagarMensalidade(1, agora, calc)).toThrow(DomainError);
  });

  it("suspende quando há mensalidade vencida há mais de 10 dias e só reativa após quitar todas vencidas", () => {
    const assinatura = criarAssinaturaPadrao(3);
    // 1ª parcela vence em 2026-01-10, 2ª em 2026-02-10
    const dia20Jan = new Date("2026-01-20T12:00:00Z"); // 10 dias exatos -> ainda não > 10
    expect(assinatura.suspenderSeInadimplente(dia20Jan)).toBe(false);
    expect(assinatura.status).toBe("ATIVA");

    const dia21Jan = new Date("2026-01-21T12:00:00Z"); // 11 dias -> suspende!
    expect(assinatura.suspenderSeInadimplente(dia21Jan)).toBe(true);
    expect(assinatura.status).toBe("SUSPENSA");
    expect(assinatura.podeFazerCheckin()).toBe(false);

    // Avança para 15 de fevereiro (ambas 1 e 2 vencidas)
    const dia15Fev = new Date("2026-02-15T12:00:00Z");
    const pag1 = assinatura.pagarMensalidade(1, dia15Fev, calc);
    expect(pag1.reativada).toBe(false);
    expect(assinatura.status).toBe("SUSPENSA");

    const pag2 = assinatura.pagarMensalidade(2, dia15Fev, calc);
    expect(pag2.reativada).toBe(true);
    expect(assinatura.status).toBe("ATIVA");
    expect(assinatura.podeFazerCheckin()).toBe(true);
  });

  it("cancelar exige nenhuma mensalidade em atraso e torna a assinatura imutável", () => {
    const assinatura = criarAssinaturaPadrao(2);
    const dia12Jan = new Date("2026-01-12T12:00:00Z");

    // 1ª parcela em atraso -> não pode cancelar
    expect(() => assinatura.cancelar(dia12Jan)).toThrow(DomainError);

    // Quita a 1ª parcela (2ª vence só em fev) -> pode cancelar
    assinatura.pagarMensalidade(1, dia12Jan, calc);
    assinatura.cancelar(dia12Jan);
    expect(assinatura.status).toBe("CANCELADA");
    expect(assinatura.podeFazerCheckin()).toBe(false);

    // Imutável após cancelamento
    expect(() => assinatura.pagarMensalidade(2, dia12Jan, calc)).toThrow(DomainError);
    expect(() => assinatura.cancelar(dia12Jan)).toThrow(DomainError);
  });
});
