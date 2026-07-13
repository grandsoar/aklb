import { jsonError, requireUser } from "@/lib/auth"
import { createConversation, store } from "@/lib/mock-data"

export async function GET() {
  try {
    await requireUser()
    return Response.json(store.conversations.filter((item) => !item.deletedAt))
  } catch (error) {
    return jsonError(error)
  }
}

export async function POST(request: Request) {
  try {
    await requireUser()
    const body = (await request.json()) as { title?: string; mode?: "free" | "rag"; kbId?: string | null }
    return Response.json(
      createConversation({
        title: body.title?.trim() || "新的对话",
        mode: body.mode || "rag",
        kbId: body.kbId ?? null,
      })
    )
  } catch (error) {
    return jsonError(error)
  }
}
