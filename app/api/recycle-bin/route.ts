import { jsonError, requireUser } from "@/lib/auth"
import { restoreOrPurgeTrash, trashItems } from "@/lib/mock-data"

export async function GET() {
  try {
    await requireUser()
    return Response.json(trashItems())
  } catch (error) {
    return jsonError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    await requireUser()
    const body = (await request.json()) as { id?: string; type?: "knowledge-base" | "document" | "conversation"; action?: "restore" | "purge" }
    if (!body.id || !body.type || !body.action) {
      return Response.json({ error: "缺少回收站操作信息" }, { status: 400 })
    }
    return Response.json(restoreOrPurgeTrash({ id: body.id, type: body.type, action: body.action }))
  } catch (error) {
    return jsonError(error)
  }
}
