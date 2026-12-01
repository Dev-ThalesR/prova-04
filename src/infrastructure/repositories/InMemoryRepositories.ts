import { Assinatura } from "@/domain/entities/Assinatura";
import { Usuario } from "@/domain/entities/Usuario";
import { AssinaturaRepository, UsuarioRepository } from "@/domain/ports";

export class InMemoryAssinaturaRepository implements AssinaturaRepository {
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

export class InMemoryUsuarioRepository implements UsuarioRepository {
  private readonly store = new Map<string, Usuario>();

  constructor(usuariosIniciais: Usuario[] = []) {
    for (const u of usuariosIniciais) {
      this.store.set(u.id, u);
    }
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.store.get(id) ?? null;
  }

  async buscarPorCpf(cpf: string): Promise<Usuario | null> {
    const limpo = cpf.replace(/\D/g, "");
    return [...this.store.values()].find((u) => u.cpf.valor === limpo) ?? null;
  }

  async listarTodos(): Promise<Usuario[]> {
    return [...this.store.values()];
  }
}
