import { jsonError, requireUser } from "@/lib/auth"
import prisma from "@/lib/prisma"
import type { ChatConversation } from "@/lib/types"

export async function GET() {
  try {
    const user = await requireUser()
    const conversations = await prisma.conversation.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      include: {
        knowledgeBase: { select: { name: true } },
        _count: { select: { messages: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { content: true },
        },
      },
    })

    const result: ChatConversation[] = conversations.map((c) => ({
      id: c.id,
      title: c.title,
      mode: c.mode as "free" | "rag",
      kbId: c.kbId,
      kbName: c.knowledgeBase?.name ?? null,
      preview: c.messages[0]?.content.slice(0, 60) || "暂无消息",
      messageCount: c._count.messages,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      deletedAt: c.deletedAt?.toISOString() ?? null,
    }))

    return Response.json(result)
  } catch (error) {
    return jsonError(error)
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser()
    const body = (await request.json()) as {
      title?: string
      mode?: "free" | "rag"
      kbId?: string | null
    }

    const conversation = await prisma.conversation.create({
      data: {
        userId: user.id,
        title: body.title?.trim() || "新的对话",
        mode: body.mode || "rag",
        kbId: body.kbId ?? null,
      },
      include: {
        knowledgeBase: { select: { name: true } },
      },
    })

    const result: ChatConversation = {
      id: conversation.id,
      title: conversation.title,
      mode: conversation.mode as "free" | "rag",
      kbId: conversation.kbId,
      kbName: conversation.knowledgeBase?.name ?? null,
      preview: "新会话已创建，等待第一条消息。",
      messageCount: 0,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
      deletedAt: null,
    }

    return Response.json(result)
  } catch (error) {
    return jsonError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser()
    const body = (await request.json()) as {
      id: string
      title?: string
      action?: "delete" | "restore"
    }

    const conversation = await prisma.conversation.findFirst({
      where: { id: body.id, userId: user.id },
    })
    if (!conversation) {
      return Response.json({ error: "对话不存在" }, { status: 404 })
    }

    const updated = await prisma.conversation.update({
      where: { id: body.id },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.action === "delete" && { deletedAt: new Date() }),
        ...(body.action === "restore" && { deletedAt: null }),
      },
    })

    return Response.json({ ok: true, id: updated.id })
  } catch (error) {
    return jsonError(error)
  }
}
