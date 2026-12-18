import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "session_token";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 365; // 365 days
export const SESSION_DURATION_JWT = "365d";
const JWT_ISSUER = "escape-web";

export type UserRole = "user" | "admin";

export interface SessionJwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  name: string;
}

function getJwtSecretBytes(): Uint8Array | null {
  const secret = process.env.JWT_SECRET || process.env.SECRET_KEY_JWT;
  if (!secret || secret.trim().length === 0) {
    return null;
  }
  return new TextEncoder().encode(secret.trim());
}

export async function signSessionJwt(
  payload: SessionJwtPayload
): Promise<string> {
  const secret = getJwtSecretBytes();
  if (!secret) {
    throw new Error(
      "JWT_SECRET environment variable is not configured. Set JWT_SECRET in your environment."
    );
  }

  return new SignJWT({
    email: payload.email,
    role: payload.role,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(JWT_ISSUER)
    .setSubject(payload.sub)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(SESSION_DURATION_JWT)
    .sign(secret);
}

export async function verifySessionJwt(
  token: string
): Promise<SessionJwtPayload | null> {
  const secret = getJwtSecretBytes();
  if (!secret || !token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, secret, {
      issuer: JWT_ISSUER,
      algorithms: ["HS256"],
    });

    const sub = payload.sub;
    const email = payload.email;
    const role = payload.role;
    const name = payload.name;

    if (
      typeof sub !== "string" ||
      sub.length === 0 ||
      typeof email !== "string" ||
      email.length === 0 ||
      (role !== "admin" && role !== "user") ||
      typeof name !== "string"
    ) {
      return null;
    }

    return { sub, email, role, name };
  } catch {
    return null;
  }
}
