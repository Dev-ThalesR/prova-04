import { describe, it, expect } from "vitest";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";
import { CPF } from "@/domain/value-objects/CPF";
import { DiaVencimento } from "@/domain/value-objects/DiaVencimento";
import { AtestadoMedico } from "@/domain/value-objects/AtestadoMedico";
import { CodigoCheckin } from "@/domain/value-objects/CodigoCheckin";
import { DomainError } from "@/domain/errors/DomainError";

describe("Value Objects", () => {
  describe("Dinheiro", () => {
    it("cria valores em reais e formata em BRL", () => {
      const valor = Dinheiro.deReais(150);
      expect(valor.centavos).toBe(15000);
      expect(valor.reais).toBe(150);
      expect(valor.formatarBRL()).toContain("150,00");
    });

    it("soma e calcula percentual com arredondamento em centavos", () => {
      const base = Dinheiro.deReais(100);
      const multa = base.percentual(2);
      const juros = base.percentual(0.5);
      expect(multa.centavos).toBe(200);
      expect(juros.centavos).toBe(50);
      expect(base.somar(multa).somar(juros).centavos).toBe(10250);
    });

    it("rejeita valores negativos", () => {
      expect(() => Dinheiro.deReais(-1)).toThrow(DomainError);
      expect(() => Dinheiro.deCentavos(-10)).toThrow(DomainError);
    });
  });

  describe("CPF", () => {
    it("aceita CPF válido formatado ou apenas dígitos", () => {
      const cpf = CPF.criar("529.982.247-25");
      expect(cpf.valor).toBe("52998224725");
      expect(cpf.formatado()).toBe("529.982.247-25");
    });

    it("rejeita CPF com dígitos repetidos ou verificador inválido", () => {
      expect(() => CPF.criar("111.111.111-11")).toThrow(DomainError);
      expect(() => CPF.criar("52998224720")).toThrow(DomainError);
      expect(() => CPF.criar("12345")).toThrow(DomainError);
    });
  });

  describe("DiaVencimento", () => {
    it("aceita apenas dias de 1 a 28", () => {
      expect(DiaVencimento.criar(1).dia).toBe(1);
      expect(DiaVencimento.criar(28).dia).toBe(28);
      expect(() => DiaVencimento.criar(0)).toThrow(DomainError);
      expect(() => DiaVencimento.criar(29)).toThrow(DomainError);
      expect(() => DiaVencimento.criar(15.5)).toThrow(DomainError);
    });

    it("gera vencimentos mensais a partir da data de contratação", () => {
      const dia = DiaVencimento.criar(10);
      const contratacao = new Date("2026-01-05T12:00:00Z");
      const datas = dia.gerarVencimentos(contratacao, 3);
      expect(datas).toHaveLength(3);
      expect(datas[0].toISOString().slice(0, 10)).toBe("2026-01-10");
      expect(datas[1].toISOString().slice(0, 10)).toBe("2026-02-10");
      expect(datas[2].toISOString().slice(0, 10)).toBe("2026-03-10");
    });

    it("inicia no mês seguinte quando dia de vencimento já passou no mês", () => {
      const dia = DiaVencimento.criar(5);
      const contratacao = new Date("2026-01-15T12:00:00Z");
      const datas = dia.gerarVencimentos(contratacao, 2);
      expect(datas[0].toISOString().slice(0, 10)).toBe("2026-02-05");
      expect(datas[1].toISOString().slice(0, 10)).toBe("2026-03-05");
    });
  });

  describe("AtestadoMedico", () => {
    it("é válido por até 90 dias a partir da emissão", () => {
      const emissao = new Date("2026-01-01T10:00:00Z");
      const atestado = AtestadoMedico.criar(emissao);

      expect(atestado.estaValidoEm(new Date("2026-01-01T10:00:00Z"))).toBe(true);
      expect(atestado.estaValidoEm(new Date("2026-04-01T10:00:00Z"))).toBe(true); // 90 dias exatos
      expect(atestado.estaValidoEm(new Date("2026-04-02T10:00:00Z"))).toBe(false); // 91 dias
      expect(atestado.estaValidoEm(new Date("2025-12-31T10:00:00Z"))).toBe(false); // emissão futura
    });
  });

  describe("CodigoCheckin", () => {
    it("formata, faz parse e valida expiração de 60 segundos", () => {
      const codigo = CodigoCheckin.criar("ass-1", 1000, "hmacsig123");
      expect(codigo.toString()).toBe("ass-1~1000.hmacsig123");

      const parsed = CodigoCheckin.parse("ass-1~1000.hmacsig123");
      expect(parsed.idAssinatura).toBe("ass-1");
      expect(parsed.instanteEmSegundos).toBe(1000);
      expect(parsed.assinatura).toBe("hmacsig123");

      expect(parsed.estaExpiradoEm(1000)).toBe(false);
      expect(parsed.estaExpiradoEm(1060)).toBe(false);
      expect(parsed.estaExpiradoEm(1061)).toBe(true);
      expect(parsed.estaExpiradoEm(999)).toBe(true);
    });

    it("rejeita formatos inválidos", () => {
      expect(() => CodigoCheckin.parse("invalido")).toThrow(DomainError);
      expect(() => CodigoCheckin.parse("ass-1~abc.sig")).toThrow(DomainError);
    });
  });
});
