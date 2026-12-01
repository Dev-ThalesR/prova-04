import crypto from "node:crypto";
import { Assinatura } from "@/domain/entities/Assinatura";
import { Mensalidade } from "@/domain/entities/Mensalidade";
import { CATALOGO_PLANOS } from "@/domain/entities/Plano";
import { Usuario } from "@/domain/entities/Usuario";
import { AtestadoMedico } from "@/domain/value-objects/AtestadoMedico";
import { CPF } from "@/domain/value-objects/CPF";
import { DiaVencimento } from "@/domain/value-objects/DiaVencimento";
import { HmacAssinador } from "../crypto/HmacAssinador";
import {
  InMemoryAssinaturaRepository,
  InMemoryUsuarioRepository,
} from "../repositories/InMemoryRepositories";
import { InMemoryNotificador, SystemRelogio } from "../services/SystemServices";

export interface FitCampusContainer {
  assinaturaRepo: InMemoryAssinaturaRepository;
  usuarioRepo: InMemoryUsuarioRepository;
  relogio: SystemRelogio;
  notificador: InMemoryNotificador;
  assinador: HmacAssinador;
  sessionSecret: string;
  gerarId: () => string;
}

const globalForFitCampus = globalThis as unknown as {
  __fitcampusContainer?: FitCampusContainer;
};

function criarContainerComSeed(): FitCampusContainer {
  const agora = new Date();
  const relogio = new SystemRelogio();
  const notificador = new InMemoryNotificador();

  const hmacSecret =
    process.env.FITCAMPUS_HMAC_SECRET ?? crypto.randomBytes(32).toString("hex");
  const sessionSecret =
    process.env.FITCAMPUS_SESSION_SECRET ?? crypto.randomBytes(32).toString("hex");

  const assinador = new HmacAssinador(hmacSecret);

  const alunoAtivo = new Usuario({
    id: "aluno-1",
    nome: "Ana Silva",
    cpf: CPF.criar("52998224725"),
    papel: "ALUNO",
  });

  const alunoInadimplente = new Usuario({
    id: "aluno-2",
    nome: "Bruno Costa",
    cpf: CPF.criar("11144477735"),
    papel: "ALUNO",
  });

  const recepcionista = new Usuario({
    id: "recep-1",
    nome: "Carla Mendes (Recepção)",
    cpf: CPF.criar("39053344705"),
    papel: "RECEPCIONISTA",
  });

  const usuarioRepo = new InMemoryUsuarioRepository([
    alunoAtivo,
    alunoInadimplente,
    recepcionista,
  ]);

  const assinaturaRepo = new InMemoryAssinaturaRepository();

  // Seed 1: Assinatura ativa da Ana (3 parcelas, 1ª paga, 2ª vence em 15 dias)
  const emissaoRecente = new Date(agora.getTime() - 10 * 86_400_000);
  const vencimentoFuturo1 = new Date(agora.getTime() + 15 * 86_400_000);
  const vencimentoFuturo2 = new Date(agora.getTime() + 45 * 86_400_000);

  const assAna = Assinatura.reconstituir({
    id: "ass-ana-01",
    usuarioId: alunoAtivo.id,
    plano: CATALOGO_PLANOS.PLUS,
    diaVencimento: DiaVencimento.criar(15),
    atestadoMedico: AtestadoMedico.criar(emissaoRecente),
    dataContratacao: emissaoRecente,
    status: "ATIVA",
    mensalidades: [
      new Mensalidade({
        numero: 1,
        vencimento: emissaoRecente,
        valor: CATALOGO_PLANOS.PLUS.valorMensal,
        situacao: "PAGA",
        dataPagamento: emissaoRecente,
      }),
      new Mensalidade({
        numero: 2,
        vencimento: vencimentoFuturo1,
        valor: CATALOGO_PLANOS.PLUS.valorMensal,
      }),
      new Mensalidade({
        numero: 3,
        vencimento: vencimentoFuturo2,
        valor: CATALOGO_PLANOS.PLUS.valorMensal,
      }),
    ],
  });

  // Seed 2: Assinatura do Bruno com parcela vencida há 15 dias (pronta para testar encargos e suspensão)
  const vencidaHa15Dias = new Date(agora.getTime() - 15 * 86_400_000);
  const proximaBruno = new Date(agora.getTime() + 15 * 86_400_000);

  const assBruno = Assinatura.reconstituir({
    id: "ass-bruno-01",
    usuarioId: alunoInadimplente.id,
    plano: CATALOGO_PLANOS.BASICO,
    diaVencimento: DiaVencimento.criar(10),
    atestadoMedico: AtestadoMedico.criar(new Date(agora.getTime() - 35 * 86_400_000)),
    dataContratacao: new Date(agora.getTime() - 35 * 86_400_000),
    status: "ATIVA",
    mensalidades: [
      new Mensalidade({
        numero: 1,
        vencimento: vencidaHa15Dias,
        valor: CATALOGO_PLANOS.BASICO.valorMensal,
      }),
      new Mensalidade({
        numero: 2,
        vencimento: proximaBruno,
        valor: CATALOGO_PLANOS.BASICO.valorMensal,
      }),
    ],
  });

  void assinaturaRepo.salvar(assAna);
  void assinaturaRepo.salvar(assBruno);

  return {
    assinaturaRepo,
    usuarioRepo,
    relogio,
    notificador,
    assinador,
    sessionSecret,
    gerarId: () => `ass-${crypto.randomUUID().slice(0, 8)}`,
  };
}

export function getContainer(): FitCampusContainer {
  if (!globalForFitCampus.__fitcampusContainer) {
    globalForFitCampus.__fitcampusContainer = criarContainerComSeed();
  }
  return globalForFitCampus.__fitcampusContainer;
}
