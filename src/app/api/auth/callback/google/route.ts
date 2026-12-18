import { TRPCError } from "@trpc/server";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
} from "@/lib/auth/session";
import { getServerTRPC } from "@/trpc/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      code?: unknown;
      accessToken?: unknown;
      tokenResponse?: { access_token?: unknown };
    } | null;

    const code =
      typeof body?.code === "string" && body.code.trim().length > 0
        ? body.code.trim()
        : undefined;
    const accessToken =
      typeof body?.accessToken === "string" && body.accessToken.trim().length > 0
        ? body.accessToken.trim()
        : typeof body?.tokenResponse?.access_token === "string" &&
            body.tokenResponse.access_token.trim().length > 0
          ? body.tokenResponse.access_token.trim()
          : undefined;

    if (!code && !accessToken) {
      return NextResponse.json(
        { status: 400, message: "Kredensial Google tidak ditemukan." },
        { status: 400 }
      );
    }

    const trpc = await getServerTRPC();
    const result = await trpc.auth.login({ code, accessToken });

    const response = NextResponse.json({
      status: 200,
      message: "Success",
      user: result.user,
    });

    response.cookies.set(
      SESSION_COOKIE_NAME,
      result.token,
      getSessionCookieOptions()
    );

    return response;
  } catch (error) {
    if (error instanceof TRPCError) {
      const status =
        error.code === "BAD_REQUEST"
          ? 400
          : error.code === "UNAUTHORIZED"
            ? 401
            : error.code === "FORBIDDEN"
              ? 403
              : 500;
      return NextResponse.json(
        { status, message: error.message },
        { status }
      );
    }

    console.error("Google OAuth callback error:", error);
    return NextResponse.json(
      { status: 500, message: "Gagal memproses login Google." },
      { status: 500 }
    );
  }
}
