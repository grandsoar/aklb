import { jsonError, requireUser } from "@/lib/auth"
import prisma from "@/lib/prisma"
import type { Activity, ChatConversation, DashboardOverview } from "@/lib/types"

const statusLabel: Record<string, string> = {
  processing: "解析中",
  completed: "已完成",
  failed: "解析失败",
}

export async function GET() {
  try {
    const user = await requireUser()

    const [
      knowledgeBasesCount,
      documentsCount,
      conversationsCount,
      trashKbCount,
      trashDocCount,
      trashConvCount,
      docProcessing,
      docCompleted,
      docFailed,
      recentDocuments,
      recentConversations,
      recentKnowledgeBases,
      recentChatsRaw,
    ] = await Promise.all([
      prisma.knowledgeBase.count({ where: { userId: user.id, deletedAt: null } }),
      prisma.document.count({ where: { userId: user.id, deletedAt: null } }),
      prisma.conversation.count({ where: { userId: user.id, deletedAt: null } }),
      prisma.knowledgeBase.count({ where: { userId: user.id, deletedAt: { not: null } } }),
      prisma.document.count({ where: { userId: user.id, deletedAt: { not: null } } }),
      prisma.conversation.count({ where: { userId: user.id, deletedAt: { not: null } } }),
      prisma.document.count({ where: { userId: user.id, deletedAt: null, status: "processing" } }),
      prisma.document.count({ where: { userId: user.id, deletedAt: null, status: "completed" } }),
      prisma.document.count({ where: { userId: user.id, deletedAt: null, status: "failed" } }),
      prisma.document.findMany({
        where: { userId: user.id, deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { knowledgeBase: { select: { name: true } } },
      }),
      prisma.conversation.findMany({
        where: { userId: user.id, deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.knowledgeBase.findMany({
        where: { userId: user.id, deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.conversation.findMany({
        where: { userId: user.id, deletedAt: null },
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: {
          knowledgeBase: { select: { name: true } },
          _count: { select: { messages: true } },
          messages: { orderBy: { createdAt: "desc" }, take: 1, select: { content: true } },
        },
      }),
    ])

    // 由最近的文档/对话/知识库记录合成动态流（无独立 Activity 表）
    const documentActivities: Activity[] = recentDocuments.map((d) => ({
      id: `doc-${d.id}`,
      type: "document",
      title: d.fileName,
      description: `${d.knowledgeBase?.name ?? "未分类"} · ${statusLabel[d.status] ?? d.status}`,
      createdAt: d.createdAt.toISOString(),
    }))

    const chatActivities: Activity[] = recentConversations.map((c) => ({
      id: `chat-${c.id}`,
      type: "chat",
      title: c.title,
      description: c.mode === "rag" ? "知识问答" : "自由聊天",
      createdAt: c.createdAt.toISOString(),
    }))

    const kbActivities: Activity[] = recentKnowledgeBases.map((k) => ({
      id: `kb-${k.id}`,
      type: "knowledge-base",
      title: k.name,
      description: k.description?.trim() || "新建知识库",
      createdAt: k.createdAt.toISOString(),
    }))

    const activities = [...documentActivities, ...chatActivities, ...kbActivities]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6)

    const recentChats: ChatConversation[] = recentChatsRaw.map((c) => ({
      id: c.id,
      title: c.title,
      mode: c.mode as "free" | "rag",
      kbId: c.kbId,
      kbName: c.knowledgeBase?.name ?? null,
      preview: c.messages[0]?.content.slice(0, 60) || "暂无消息",
      messageCount: c._count.messages,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      deletedAt: null,
    }))

    const overview: DashboardOverview = {
      stats: {
        knowledgeBases: knowledgeBasesCount,
        documents: documentsCount,
        conversations: conversationsCount,
        trashItems: trashKbCount + trashDocCount + trashConvCount,
      },
      documentStatus: {
        processing: docProcessing,
        completed: docCompleted,
        failed: docFailed,
      },
      activities,
      recentChats,
    }

    return Response.json(overview)
  } catch (error) {
    return jsonError(error)
  }
}
