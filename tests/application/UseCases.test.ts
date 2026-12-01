import { describe, it, expect, beforeEach } from "vitest";
import { ContratarPlano } from "@/application/use-cases/ContratarPlano";
import { PagarMensalidade } from "@/application/use-cases/PagarMensalidade";
import { GerarCodigoCheckin } from "@/application/use-cases/GerarCodigoCheckin";
import { ValidarCheckin } from "@/application/use-cases/ValidarCheckin";
import { SuspenderInadimplentes } from "@/application/use-cases/SuspenderInadimplentes";
import { CancelarAssinatura } from "@/application/use-cases/CancelarAssinatura";
import { ListarMinhasMensalidades } from "@/application/use-cases/ListarMinhasMensalidades";
import { Assinatura } from "@/domain/entities/Assinatura";
import { Usuario } from "@/domain/entities/Usuario";
import { Assinador, AssinaturaRepository, Notificador, Relogio, UsuarioRepository } from "@/domain/ports";
import { CPF } from "@/domain/value-objects/CPF";
import { DomainError } from "@/domain/errors/DomainError";

class FakeRelogio implements Relogio {
  constructor(private current: Date) {}
  agora(): Date {
    return new Date(this.current.getTime());
  }
  avancarSegundos(segundos: number): void {
    this.current = new Date(this.current.getTime() + segundos * 1000);
  }
  avancarDias(dias: number): void {
    this.current = new Date(this.current.getTime() + dias * 86_400_000);
  }
}

class FakeNotificador implements Notificador {
  public readonly mensagens: Array<{ usuarioId: string; mensagem: string }> = [];
  async notificar(usuarioId: string, mensagem: string): Promise<void> {
    this.mensagens.push({ usuarioId, mensagem });
  }
}

class FakeAssinador implements Assinador {
  assinar(payload: string): string {
    return `sig-${Buffer.from(payload).toString("hex")}`;
  }
  verificar(payload: string, assinatura: string): boolean {
    return this.assinar(payload) === assinatura;
  }
}

class FakeAssinaturaRepo implements AssinaturaRepository {
  private readonly store = new Map<string, Assinatura>();
  async buscarPorId(id: string): Promise<Assinatura | null> {
    return this.store.get(id) ?? null;
  }
  async listarPorUsuario(usuarioId: string): Promise<Assinatura[]> {
    return [...this.store.values()].filter((a) => a.usuarioId === usuarioId);
  }
  async listarTodas(): Promise<Assinatura[]> {
    return [...this.store.values()];
  }
  async salvar(assinatura: Assinatura): Promise<void> {
    this.store.set(assinatura.id, assinatura);
  }
}

class FakeUsuarioRepo implements UsuarioRepository {
  private readonly users = new Map<string, Usuario>();
  constructor(list: Usuario[]) {
    for (const u of list) this.users.set(u.id, u);
  }
  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.users.get(id) ?? null;
  }
  async buscarPorCpf(cpf: string): Promise<Usuario | null> {
    return [...this.users.values()].find((u) => u.cpf.valor === cpf) ?? null;
  }
  async listarTodos(): Promise<Usuario[]> {
    return [...this.users.values()];
  }
}

describe("Casos de Uso FitCampus", () => {
  let relogio: FakeRelogio;
  let notificador: FakeNotificador;
  let assinador: FakeAssinador;
  let assinaturaRepo: FakeAssinaturaRepo;
  let usuarioRepo: FakeUsuarioRepo;

  const aluno = new Usuario({
    id: "aluno-1",
    nome: "Ana Silva",
    cpf: CPF.criar("52998224725"),
    papel: "ALUNO",
  });

  const recepcionista = new Usuario({
    id: "rec-1",
    nome: "Carlos Souza",
    cpf: CPF.criar("11144477735"),
    papel: "RECEPCIONISTA",
  });

  beforeEach(() => {
    relogio = new FakeRelogio(new Date("2026-03-05T10:00:00Z"));
    notificador = new FakeNotificador();
    assinador = new FakeAssinador();
    assinaturaRepo = new FakeAssinaturaRepo();
    usuarioRepo = new FakeUsuarioRepo([aluno, recepcionista]);
  });

  it("fluxo completo: contratar, pagar com notificação, gerar check-in e validar dentro/fora de 60s", async () => {
    let seq = 1;
    const contratar = new ContratarPlano(assinaturaRepo, usuarioRepo, relogio, () => `ass-${seq++}`);
    const pagar = new PagarMensalidade(assinaturaRepo, relogio, notificador);
    const gerarCheckin = new GerarCodigoCheckin(assinaturaRepo, relogio, assinador);
    const validarCheckin = new ValidarCheckin(assinaturaRepo, usuarioRepo, relogio, assinador);
    const listar = new ListarMinhasMensalidades(assinaturaRepo, relogio);

    const contratada = await contratar.executar({
      usuarioId: aluno.id,
      codigoPlano: "PLUS",
      quantidadeParcelas: 3,
      diaVencimento: 10,
      dataEmissaoAtestado: new Date("2026-02-20T10:00:00Z"),
    });

    expect(contratada.assinaturaId).toBe("ass-1");
    expect(contratada.quantidadeParcelas).toBe(3);

    const pag = await pagar.executar({
      usuarioId: aluno.id,
      assinaturaId: "ass-1",
      numeroParcela: 1,
    });
    expect(pag.valorTotalPagoCentavos).toBe(15000);
    expect(notificador.mensagens).toHaveLength(1);
    expect(notificador.mensagens[0].usuarioId).toBe(aluno.id);

    const codigo = await gerarCheckin.executar({ usuarioId: aluno.id, assinaturaId: "ass-1" });
    const validacaoOk = await validarCheckin.executar({
      recepcionistaId: recepcionista.id,
      codigoBruto: codigo.codigo,
    });
    expect(validacaoOk.valido).toBe(true);
    expect(validacaoOk.alunoNome).toBe("Ana Silva");

    // Após 61 segundos, o código expira
    relogio.avancarSegundos(61);
    const validacaoExpirada = await validarCheckin.executar({
      recepcionistaId: recepcionista.id,
      codigoBruto: codigo.codigo,
    });
    expect(validacaoExpirada.valido).toBe(false);

    const listagem = await listar.executar(aluno.id);
    expect(listagem).toHaveLength(1);
    expect(listagem[0].mensalidades[0].situacao).toBe("PAGA");
  });

  it("suspende inadimplentes (> 10 dias), bloqueia check-in e reativa após quitação", async () => {
    const contratar = new ContratarPlano(assinaturaRepo, usuarioRepo, relogio, () => "ass-inad");
    const suspender = new SuspenderInadimplentes(assinaturaRepo, usuarioRepo, relogio);
    const gerarCheckin = new GerarCodigoCheckin(assinaturaRepo, relogio, assinador);
    const pagar = new PagarMensalidade(assinaturaRepo, relogio, notificador);

    await contratar.executar({
      usuarioId: aluno.id,
      codigoPlano: "BASICO",
      quantidadeParcelas: 2,
      diaVencimento: 10,
      dataEmissaoAtestado: new Date("2026-03-01T10:00:00Z"),
    });

    // Vencimento 10/03 -> avança para 21/03 (11 dias de atraso)
    relogio.avancarDias(16);
    const susp = await suspender.executar({ recepcionistaId: recepcionista.id });
    expect(susp.totalSuspensas).toBe(1);

    await expect(
      gerarCheckin.executar({ usuarioId: aluno.id, assinaturaId: "ass-inad" })
    ).rejects.toThrow(DomainError);

    // Paga a parcela 1 vencida (com encargos de 11 dias: 2% + 5.5% = 7.5%)
    const pag = await pagar.executar({
      usuarioId: aluno.id,
      assinaturaId: "ass-inad",
      numeroParcela: 1,
    });
    expect(pag.encargosCentavos).toBe(750);
    expect(pag.reativada).toBe(true);
    expect(pag.statusAssinatura).toBe("ATIVA");
  });

  it("cancela assinatura apenas sem atraso", async () => {
    const contratar = new ContratarPlano(assinaturaRepo, usuarioRepo, relogio, () => "ass-cancel");
    const cancelar = new CancelarAssinatura(assinaturaRepo, relogio);

    await contratar.executar({
      usuarioId: aluno.id,
      codigoPlano: "BASICO",
      quantidadeParcelas: 1,
      diaVencimento: 10,
      dataEmissaoAtestado: new Date("2026-03-01T10:00:00Z"),
    });

    const res = await cancelar.executar({ usuarioId: aluno.id, assinaturaId: "ass-cancel" });
    expect(res.status).toBe("CANCELADA");
  });
});
