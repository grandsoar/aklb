import OSS from "ali-oss"
import { tasks } from "@trigger.dev/sdk"
import type { NextRequest } from "next/server"

import { jsonError, requireUser } from "@/lib/auth"
import prisma from "@/lib/prisma"
import type { processDocumentTask } from "@/trigger/document-processing"

const ossClient = new OSS({
  region: process.env.ALIYUN_OSS_REGION!,
  accessKeyId: process.env.ALIYUN_OSS_ACCESS_KEY_ID!,
  accessKeySecret: process.env.ALIYUN_OSS_ACCESS_KEY_SECRET!,
  bucket: process.env.ALIYUN_OSS_BUCKET!,
})

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser()
    const kbId = request.nextUrl.searchParams.get("kbId") || undefined
    const search = request.nextUrl.searchParams.get("search")?.trim() || undefined

    const documents = await prisma.document.findMany({
      where: {
        userId: user.id,
        deletedAt: null,
        kbId,
        fileName: search ? { contains: search, mode: "insensitive" } : undefined,
      },
      include: {
        knowledgeBase: { select: { name: true } },
        chunks: { orderBy: { index: "asc" } },
      },
      orderBy: { updatedAt: "desc" },
    })

    return Response.json(
      documents.map(({ knowledgeBase, chunks, ...document }) => ({
        ...document,
        kbName: knowledgeBase.name,
        chunks,
        chunkCount: chunks.length,
        url: ossClient.signatureUrl(document.storageKey, { expires: 3600 }),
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
      kbId?: string
      fileName?: string
      fileType?: string
      fileSize?: number
      storageKey?: string
    }
    if (!body.kbId || !body.fileName || !body.fileType || !body.storageKey) {
      return Response.json({ error: "缺少上传文档信息" }, { status: 400 })
    }

    const knowledgeBase = await prisma.knowledgeBase.findFirst({
      where: { id: body.kbId, userId: user.id, deletedAt: null },
      select: { id: true, name: true },
    })
    if (!knowledgeBase) {
      return Response.json({ error: "请选择有效的知识库" }, { status: 404 })
    }

    const document = await prisma.document.create({
      data: {
        kbId: knowledgeBase.id,
        fileName: body.fileName,
        fileType: body.fileType.toLowerCase(),
        fileSize: body.fileSize ?? 0,
        userId: user.id,
        title: body.fileName.replace(/\.[^.]+$/, ""),
        storageKey: body.storageKey,
      },
    })

    await tasks.trigger<typeof processDocumentTask>("process-document", {
      documentId: document.id,
    })

    return Response.json(
      {
        ...document,
        kbName: knowledgeBase.name,
        chunks: [],
        chunkCount: 0,
        errorMessage: null,
      },
      { status: 201 },
    )
  } catch (error) {
    return jsonError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser()
    const body = (await request.json()) as {
      id?: string
      action?: "delete" | "restore" | "purge"
    }
    if (!body.id) {
      return Response.json({ error: "缺少文档 ID" }, { status: 400 })
    }

    const document = await prisma.document.findFirst({
      where: { id: body.id, userId: user.id },
      select: { id: true },
    })
    if (!document) {
      return Response.json({ error: "文档不存在" }, { status: 404 })
    }

    if (body.action === "purge") {
      await prisma.document.delete({ where: { id: body.id } })
      return Response.json({ ok: true })
    }

    const updated = await prisma.document.update({
      where: { id: body.id },
      data: { deletedAt: body.action === "restore" ? null : new Date() },
    })
    return Response.json(updated)
  } catch (error) {
    return jsonError(error)
  }
}
