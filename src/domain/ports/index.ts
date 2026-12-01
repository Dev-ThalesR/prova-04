import { Assinatura } from "../entities/Assinatura";
import { Usuario } from "../entities/Usuario";

export interface AssinaturaRepository {
  buscarPorId(id: string): Promise<Assinatura | null>;
  listarPorUsuario(usuarioId: string): Promise<Assinatura[]>;
  listarTodas(): Promise<Assinatura[]>;
  salvar(assinatura: Assinatura): Promise<void>;
}

export interface UsuarioRepository {
  buscarPorId(id: string): Promise<Usuario | null>;
  buscarPorCpf(cpf: string): Promise<Usuario | null>;
  listarTodos(): Promise<Usuario[]>;
}

export interface Relogio {
  agora(): Date;
}

export interface Notificador {
  notificar(usuarioId: string, mensagem: string): Promise<void>;
}

export interface Assinador {
  assinar(payload: string): string;
  verificar(payload: string, assinatura: string): boolean;
}
