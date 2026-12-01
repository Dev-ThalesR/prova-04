import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import {
  criarTokenSessao,
  obterUsuarioSessao,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SEGUNDOS,
} from "@/infrastructure/auth/session";
import { tratarErroApi } from "@/infrastructure/http/apiHelpers";

const loginSchema = z.object({
  usuarioId: z.string().min(1, "ID de usuário obrigatório."),
});

export async function GET() {
  const { usuarioRepo } = getContainer();
  const usuarios = await usuarioRepo.listarTodos();
  const atual = await obterUsuarioSessao();

  return NextResponse.json({
    usuarioAtual: atual
      ? {
          id: atual.id,
          nome: atual.nome,
          cpf: atual.cpf.formatado(),
          papel: atual.papel,
        }
      : null,
    usuariosDisponiveis: usuarios.map((u) => ({
      id: u.id,
      nome: u.nome,
      cpf: u.cpf.formatado(),
      papel: u.papel,
    })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { usuarioId } = loginSchema.parse(body);

    const { usuarioRepo } = getContainer();
    const usuario = await usuarioRepo.buscarPorId(usuarioId);
    if (!usuario) {
      return NextResponse.json({ erro: "Usuário não encontrado." }, { status: 404 });
    }

    const token = criarTokenSessao(usuario);
    const res = NextResponse.json({
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        cpf: usuario.cpf.formatado(),
        papel: usuario.papel,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SEGUNDOS,
    });

    return res;
  } catch (err) {
    return tratarErroApi(err);
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
