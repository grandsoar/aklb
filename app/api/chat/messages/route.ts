import { jsonError, requireUser } from "@/lib/auth"
import prisma from "@/lib/prisma"
import type { ChatMessage } from "@/lib/types"

export async function GET(request: Request) {
  try {
    const user = await requireUser()
    const { searchParams } = new URL(request.url)
    const conversationId = searchParams.get("conversationId")

    if (!conversationId) {
      return Response.json({ error: "缺少 conversationId" }, { status: 400 })
    }

    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: user.id },
    })
    if (!conversation) {
      return Response.json({ error: "对话不存在" }, { status: 404 })
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      include: {
        citations: {
          include: {
            document: { select: { fileName: true } },
          },
        },
      },
    })

    const result: ChatMessage[] = messages.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      role: m.role as "user" | "assistant",
      content: m.content,
      citations: m.citations.map((c) => ({
        id: c.id,
        documentId: c.documentId,
        documentName: c.document.fileName,
        chunkId: c.chunkId,
        quote: c.quote,
      })),
      createdAt: m.createdAt.toISOString(),
    }))

    return Response.json(result)
  } catch (error) {
    return jsonError(error)
  }
}
