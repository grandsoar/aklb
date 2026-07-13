import { jsonError, requireUser } from "@/lib/auth"
import { activeDocuments, activeKnowledgeBases, store, trashItems } from "@/lib/mock-data"

export async function GET() {
  try {
    await requireUser()
    return Response.json({
      stats: {
        knowledgeBases: activeKnowledgeBases().length,
        documents: activeDocuments().length,
        conversations: store.conversations.filter((item) => !item.deletedAt).length,
        trashItems: trashItems().length,
      },
      activities: store.activities.slice(0, 6),
      recentChats: store.conversations.filter((item) => !item.deletedAt).slice(0, 3),
    })
  } catch (error) {
    return jsonError(error)
  }
}
