// app/api/register/route.ts
import { createSession, jsonError } from "@/lib/auth"
import prisma  from "@/lib/prisma"
import bcrypt from "bcryptjs"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string
      password?: string
      nickname?: string
    }
    const email = body.email?.trim().toLowerCase()
    const password = body.password ?? ""
    const nickname = body.nickname?.trim() || email?.split("@")[0] || "知识库用户"

    if (!email || !email.includes("@")) {
      return Response.json({ error: "请输入有效邮箱" }, { status: 400 })
    }
    if (password.length < 8) {
      return Response.json({ error: "密码至少 8 位" }, { status: 400 })
    }

    // 使用事务，但不再需要嵌套创建，直接 insert
    const user = await prisma.$transaction(async (tx) => {
      // 1. 检查邮箱是否已注册
      const existing = await tx.user.findUnique({ where: { email } })
      if (existing) {
        throw new ConflictError("该邮箱已被注册")
      }

      // 2. 哈希密码
      const hashedPassword = await bcrypt.hash(password, 10)

      // 3. 创建用户（passwordHash 直接设值）
      const newUser = await tx.user.create({
        data: {
          email,
          nickname,
          passwordHash: hashedPassword,
        },
        select: {
          id: true,
          email: true,
          nickname: true,
          createdAt: true,
          // 不返回 passwordHash，确保安全
        },
      })

      return newUser
    })

    // 4. 创建会话（JWT 等）
    const sessionUser = { ...user, createdAt: user.createdAt.toISOString() }
    await createSession(sessionUser)

    return Response.json(user)
  } catch (error) {
    if (error instanceof ConflictError) {
      return Response.json({ error: error.message }, { status: 409 })
    }
    if (isPrismaUniqueError(error)) {
      return Response.json({ error: "该邮箱已被注册" }, { status: 409 })
    }
    return jsonError(error)
  }
}

// 自定义错误（可提到 lib/errors.ts）
class ConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ConflictError"
  }
}

// 判断 Prisma 唯一约束错误
function isPrismaUniqueError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as any).code === "P2002"
  )
}