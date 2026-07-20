import { jsonError, requireUser } from "@/lib/auth"
import prisma from "@/lib/prisma"

const DEFAULT_COLOR = "#0f766e"

export async function GET() {
  try {
    const user = await requireUser()
    const knowledgeBases = await prisma.knowledgeBase.findMany({
      where: { userId: user.id, deletedAt: null },
      include: {
        _count: {
          select: { documents: { where: { deletedAt: null } } },
        },
      },
      orderBy: { updatedAt: "desc" },
    })

    return Response.json(
      knowledgeBases.map(({ _count, ...knowledgeBase }) => ({
        ...knowledgeBase,
        documentCount: _count.documents,
      })),
    )
  } catch (error) {
    return jsonError(error)
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser()
    const body = (await request.json()) as {
      name?: string
      description?: string
      isPublic?: boolean
      color?: string
    }
    const name = body.name?.trim()
    if (!name) {
      return Response.json({ error: "知识库名称不能为空" }, { status: 400 })
    }

    const knowledgeBase = await prisma.knowledgeBase.create({
      data: {
        userId: user.id,
        name,
        description: body.description?.trim() || null,
        isPublic: Boolean(body.isPublic),
        color: body.color || DEFAULT_COLOR,
      },
    })
    return Response.json({ ...knowledgeBase, documentCount: 0 }, { status: 201 })
  } catch (error) {
    return jsonError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser()
    const body = (await request.json()) as {
      id?: string
      name?: string
      description?: string
      isPublic?: boolean
      color?: string
      action?: "delete" | "restore"
    }
    if (!body.id) {
      return Response.json({ error: "缺少知识库 ID" }, { status: 400 })
    }
    if (body.name !== undefined && !body.name.trim()) {
      return Response.json({ error: "知识库名称不能为空" }, { status: 400 })
    }

    const existing = await prisma.knowledgeBase.findFirst({
      where: { id: body.id, userId: user.id },
      select: { id: true },
    })
    if (!existing) {
      return Response.json({ error: "知识库不存在" }, { status: 404 })
    }

    const knowledgeBase = await prisma.knowledgeBase.update({
      where: { id: body.id },
      data: {
        name: body.name?.trim(),
        description:
          body.description === undefined ? undefined : body.description.trim() || null,
        isPublic: body.isPublic,
        color: body.color,
        deletedAt:
          body.action === "delete"
            ? new Date()
            : body.action === "restore"
              ? null
              : undefined,
      },
      include: {
        _count: {
          select: { documents: { where: { deletedAt: null } } },
        },
      },
    })

    const { _count, ...result } = knowledgeBase
    return Response.json({ ...result, documentCount: _count.documents })
  } catch (error) {
    return jsonError(error)
  }
}
