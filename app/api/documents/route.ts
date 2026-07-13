import { NextRequest } from "next/server"

import { jsonError, requireUser } from "@/lib/auth"
import { activeDocuments, createDocument, updateDocument } from "@/lib/mock-data"

export async function GET(request: NextRequest) {
  try {
    await requireUser()
    const kbId = request.nextUrl.searchParams.get("kbId") || undefined
    const search = request.nextUrl.searchParams.get("search") || undefined
    return Response.json(activeDocuments(kbId, search))
  } catch (error) {
    return jsonError(error)
  }
}

export async function POST(request: Request) {
  try {
    await requireUser()
    const body = (await request.json()) as { kbId?: string; fileName?: string; fileType?: string; fileSize?: number }
    if (!body.kbId || !body.fileName || !body.fileType) {
      return Response.json({ error: "缺少上传文档信息" }, { status: 400 })
    }
    return Response.json(
      createDocument({
        kbId: body.kbId,
        fileName: body.fileName,
        fileType: body.fileType,
        fileSize: body.fileSize ?? 0,
      })
    )
  } catch (error) {
    return jsonError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    await requireUser()
    const body = (await request.json()) as { id?: string; action?: "delete" | "restore" | "purge" }
    if (!body.id) return Response.json({ error: "缺少文档 ID" }, { status: 400 })
    return Response.json(updateDocument({ id: body.id, action: body.action || "delete" }))
  } catch (error) {
    return jsonError(error)
  }
}
