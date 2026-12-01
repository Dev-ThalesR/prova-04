import { Notificador, Relogio } from "@/domain/ports";

export class SystemRelogio implements Relogio {
  agora(): Date {
    return new Date();
  }
}

export interface NotificacaoItem {
  id: string;
  usuarioId: string;
  mensagem: string;
  criadaEmISO: string;
}

export class InMemoryNotificador implements Notificador {
  private readonly logs: NotificacaoItem[] = [];

  async notificar(usuarioId: string, mensagem: string): Promise<void> {
    this.logs.unshift({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      usuarioId,
      mensagem,
      criadaEmISO: new Date().toISOString(),
    });
  }

  listarPorUsuario(usuarioId: string): NotificacaoItem[] {
    return this.logs.filter((n) => n.usuarioId === usuarioId);
  }
}
