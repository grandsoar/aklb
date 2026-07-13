import { jsonError, requireUser } from "@/lib/auth"
import { activeKnowledgeBases, createKnowledgeBase, updateKnowledgeBase } from "@/lib/mock-data"

export async function GET() {
  try {
    await requireUser()
    return Response.json(activeKnowledgeBases())
  } catch (error) {
    return jsonError(error)
  }
}

export async function POST(request: Request) {
  try {
    await requireUser()
    const body = (await request.json()) as { name?: string; description?: string; isPublic?: boolean }
    if (!body.name?.trim()) {
      return Response.json({ error: "知识库名称不能为空" }, { status: 400 })
    }
    return Response.json(
      createKnowledgeBase({
        name: body.name.trim(),
        description: body.description?.trim(),
        isPublic: Boolean(body.isPublic),
      })
    )
  } catch (error) {
    return jsonError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    await requireUser()
    const body = (await request.json()) as {
      id?: string
      name?: string
      description?: string
      isPublic?: boolean
      action?: "delete" | "restore"
    }
    if (!body.id) return Response.json({ error: "缺少知识库 ID" }, { status: 400 })
    return Response.json(updateKnowledgeBase({ ...body, id: body.id }))
  } catch (error) {
    return jsonError(error)
  }
}
