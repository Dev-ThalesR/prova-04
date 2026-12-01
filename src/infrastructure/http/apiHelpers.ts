import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError } from "@/domain/errors/DomainError";
import { PapelUsuario, Usuario } from "@/domain/entities/Usuario";
import { obterUsuarioSessao } from "../auth/session";

export async function exigirSessao(
  papeisPermitidos?: PapelUsuario[]
): Promise<{ usuario: Usuario } | { response: NextResponse }> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) {
    return {
      response: NextResponse.json({ erro: "Autenticação necessária." }, { status: 401 }),
    };
  }

  if (papeisPermitidos && !papeisPermitidos.includes(usuario.papel)) {
    return {
      response: NextResponse.json(
        { erro: "Acesso negado para o seu perfil." },
        { status: 403 }
      ),
    };
  }

  return { usuario };
}

export function tratarErroApi(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        erro: "Dados de entrada inválidos.",
        detalhes: err.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  if (err instanceof DomainError) {
    const status =
      err.code === "ACESSO_NEGADO" || err.code === "PAPEL_NAO_AUTORIZADO"
        ? 403
        : err.code === "ASSINATURA_NAO_ENCONTRADA" || err.code === "USUARIO_NAO_ENCONTRADO"
          ? 404
          : 400;
    return NextResponse.json({ erro: err.message, codigo: err.code }, { status });
  }

  console.error("[FitCampus API Error]", err);
  return NextResponse.json({ erro: "Erro interno no servidor." }, { status: 500 });
}
