import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";

export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json(
      { status: 401, message: "Not authenticated.", user: null },
      { status: 401 }
    );
  }

  return NextResponse.json({
    status: 200,
    message: "Success",
    user,
  });
}
