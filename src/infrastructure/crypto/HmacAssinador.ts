import crypto from "node:crypto";
import { Assinador } from "@/domain/ports";

export class HmacAssinador implements Assinador {
  constructor(private readonly secret: string) {
    if (!secret || secret.length < 16) {
      throw new Error("Segredo HMAC deve ter pelo menos 16 caracteres.");
    }
  }

  assinar(payload: string): string {
    return crypto.createHmac("sha256", this.secret).update(payload).digest("base64url");
  }

  verificar(payload: string, assinatura: string): boolean {
    const esperada = this.assinar(payload);
    const bufA = Buffer.from(esperada);
    const bufB = Buffer.from(assinatura);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }
}
