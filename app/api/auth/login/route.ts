import { createSession, jsonError } from "@/lib/auth"
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string }
    const email = body.email?.trim().toLowerCase()
    const password = body.password ?? ""

    if (!email || !email.includes("@")) {
      return Response.json({ error: "请输入有效邮箱" }, { status: 400 })
    }
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return Response.json({ error: "账号不存在，请先注册" }, { status: 401 })
    }
    //验证密码
     const isPasswordValid = await bcrypt.compare(password, user.passwordHash)
    if (!isPasswordValid) {
      return Response.json({ error: "邮箱或密码错误" }, { status: 401 })
    }

    const { passwordHash, ...safeUser } = user
    const sessionUser = { ...safeUser, createdAt: safeUser.createdAt.toISOString() }
    await createSession(sessionUser)

    return Response.json(safeUser)
  } catch (error) {
    return jsonError(error)
  }
}
