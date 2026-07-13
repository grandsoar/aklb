import { createSession, jsonError } from "@/lib/auth"
import { hasCredential, verifyPassword } from "@/lib/credentials"
import { findOrCreateLoginUser } from "@/lib/mock-data"
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string }
    const email = body.email?.trim().toLowerCase()
    const password = body.password ?? ""

    if (!email || !email.includes("@")) {
      return Response.json({ error: "请输入有效邮箱" }, { status: 400 })
    }
    if (!hasCredential(email)) {
      return Response.json({ error: "账号不存在，请先注册" }, { status: 401 })
    }
    if (!(await verifyPassword(email, password))) {
      return Response.json({ error: "邮箱或密码错误" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      throw new Error("用户不存在")
    }
    await createSession(user)

    return Response.json(user)
  } catch (error) {
    return jsonError(error)
  }
}
