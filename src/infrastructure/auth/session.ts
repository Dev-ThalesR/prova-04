import crypto from "node:crypto";
import { cookies } from "next/headers";
import { PapelUsuario, Usuario } from "@/domain/entities/Usuario";
import { getContainer } from "../container";

const SESSION_COOKIE_NAME = "fitcampus_session";
const SESSION_TTL_SEGUNDOS = 60 * 60 * 4; // 4 horas

interface SessionPayload {
  usuarioId: string;
  papel: PapelUsuario;
  exp: number;
}

function assinarSession(payloadB64: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

export function criarTokenSessao(usuario: Usuario): string {
  const { sessionSecret } = getContainer();
  const payload: SessionPayload = {
    usuarioId: usuario.id,
    papel: usuario.papel,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEGUNDOS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = assinarSession(payloadB64, sessionSecret);
  return `${payloadB64}.${sig}`;
}

export function verificarTokenSessao(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const { sessionSecret } = getContainer();
  const esperada = assinarSession(payloadB64, sessionSecret);
  const bufA = Buffer.from(esperada);
  const bufB = Buffer.from(sig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as SessionPayload;
    if (!decoded.usuarioId || !decoded.papel || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function obterUsuarioSessao(): Promise<Usuario | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verificarTokenSessao(token);
  if (!payload) return null;

  const { usuarioRepo } = getContainer();
  const usuario = await usuarioRepo.buscarPorId(payload.usuarioId);
  if (!usuario || usuario.papel !== payload.papel) return null;
  return usuario;
}

export { SESSION_COOKIE_NAME, SESSION_TTL_SEGUNDOS };
