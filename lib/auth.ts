import { cookies } from "next/headers"
import { SignJWT, jwtVerify } from "jose"

import type { User } from "@/lib/types"

export const SESSION_COOKIE = "aklb_session"

const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET || "dev-only-secret-change-before-production"
)

type SessionPayload = {
  user: User
  exp: number
}

export async function encryptSession(user: User) {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret)
}

export async function decryptSession(value?: string): Promise<SessionPayload | null> {
  if (!value) return null

  try {
    const { payload } = await jwtVerify(value, secret, { algorithms: ["HS256"] })
    if (!payload.user || typeof payload.user !== "object") return null
    return payload as SessionPayload
  } catch {
    return null
  }
}

export async function getSessionUser() {
  const cookieStore = await cookies()
  const session = await decryptSession(cookieStore.get(SESSION_COOKIE)?.value)
  return session?.user ?? null
}

export async function requireUser() {
  const user = await getSessionUser()
  if (!user) {
    throw new Response(JSON.stringify({ error: "未登录" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    })
  }
  return user
}

export async function createSession(user: User) {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, await encryptSession(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  })
}

export async function clearSession() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}

export function jsonError(error: unknown) {
  if (error instanceof Response) return error
  return Response.json({ error: error instanceof Error ? error.message : "服务器错误" }, { status: 500 })
}
