import { openai } from "@ai-sdk/openai"
import { convertToModelMessages, streamText, type UIMessage } from "ai"

import { jsonError, requireUser } from "@/lib/auth"
import { activeDocuments, store } from "@/lib/mock-data"

function fallbackStream(text: string) {
  const encoder = new TextEncoder()
  const chunks = text.match(/.{1,18}/gu) ?? [text]
  return new Response(
    new ReadableStream({
      async start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk))
          await new Promise((resolve) => setTimeout(resolve, 28))
        }
        controller.close()
      },
    }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } }
  )
}

export async function POST(request: Request) {
  try {
    await requireUser()
    const body = (await request.json()) as {
      messages?: UIMessage[]
      prompt?: string
      mode?: "free" | "rag"
      kbId?: string | null
      conversationId?: string | null
    }
    const mode = body.mode || "rag"
    const lastMessage = body.prompt || body.messages?.at(-1)?.parts?.map((part) => (part.type === "text" ? part.text : "")).join("") || ""
    const docs = mode === "rag" ? activeDocuments(body.kbId || undefined).slice(0, 3) : []
    const context = docs.map((doc, index) => `[${index + 1}] ${doc.fileName}: ${doc.parsedText}`).join("\n")
    const system =
      mode === "rag"
        ? `你是个人知识库 AI 助手。只基于给定上下文回答，并在相关句子后使用 [1] 这样的引用标记。\n\n上下文:\n${context}`
        : "你是简洁、可靠的 AI 助手，回答要适合前端工程师项目演示。"

    if (body.conversationId) {
      const conversation = store.conversations.find((item) => item.id === body.conversationId)
      if (conversation) {
        conversation.preview = lastMessage.slice(0, 60) || conversation.preview
        conversation.messageCount += 2
        conversation.updatedAt = new Date().toISOString()
      }
    }

    if (process.env.OPENAI_API_KEY) {
      const result = streamText({
        model: openai("gpt-4o"),
        system,
        messages: body.messages ? convertToModelMessages(body.messages) : [{ role: "user", content: lastMessage }],
      })
      return result.toTextStreamResponse()
    }

    const citations = docs.length ? `\n\n引用来源：${docs.map((doc, index) => `[${index + 1}] ${doc.fileName}`).join("；")}` : ""
    return fallbackStream(
      mode === "rag"
        ? `我会按知识库上下文回答：${lastMessage || "你可以问我文档里的重点"}。当前检索先按 kbId 隔离，再在 pgvector chunk 表中召回 top_k 切片，最后拼接上下文生成答案。${citations}`
        : `这是自由聊天模式的演示回答：${lastMessage || "你好"}。接入 OPENAI_API_KEY 后这里会直接走 Vercel AI SDK 的 gpt-4o 流式输出。`
    )
  } catch (error) {
    return jsonError(error)
  }
}
