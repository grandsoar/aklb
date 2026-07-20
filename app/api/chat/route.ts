import { createDeepSeek } from "@ai-sdk/deepseek";
import { OpenAIEmbeddings } from "@langchain/openai";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

import { Prisma } from "@/generated/prisma/client";
import { jsonError, requireUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

const deepseek = createDeepSeek({
  baseURL: "https://api.deepseek.com",
  apiKey: process.env.DEEPSEEK_API_KEY!,
});

const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-v4",
  apiKey: process.env.DASHSCOPE_API_KEY,
  configuration: {
    baseURL:
      "https://ws-mhwbpkea57unqj2h.cn-beijing.maas.aliyuncs.com/compatible-mode/v1",
  },
  dimensions: 1536,
});

function fallbackStream(text: string) {
  const encoder = new TextEncoder();
  const chunks = text.match(/.{1,18}/gu) ?? [text];
  return new Response(
    new ReadableStream({
      async start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
          await new Promise((resolve) => setTimeout(resolve, 28));
        }
        controller.close();
      },
    }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = (await request.json()) as {
      messages?: UIMessage[];
      prompt?: string;
      mode?: "free" | "rag";
      kbId?: string | null;
      conversationId?: string | null;
    };
    const lastMessage =
      body.prompt ||
      body.messages
        ?.at(-1)
        ?.parts?.map((part) => (part.type === "text" ? part.text : ""))
        .join("") ||
      "";

    // Ensure conversation exists in DB, and resolve effective mode/kbId
    let conversationId = body.conversationId;
    let mode = body.mode || "rag";
    let kbId = body.kbId ?? null;

    if (!conversationId) {
      const conversation = await prisma.conversation.create({
        data: {
          userId: user.id,
          title: lastMessage.slice(0, 30) || "新的对话",
          mode: mode,
          kbId: kbId,
        },
      });
      conversationId = conversation.id;
    } else {
      // 从数据库读取会话创建时设定的模式和知识库，确保上下文一致性
      const existingConv = await prisma.conversation.findFirst({
        where: { id: conversationId, userId: user.id },
        select: {
          mode: true,
          kbId: true,
          title: true,
          _count: { select: { messages: true } },
        },
      });
      if (existingConv) {
        mode = existingConv.mode as "free" | "rag";
        kbId = existingConv.kbId;
      }
      // 首条消息时用用户提问自动生成标题（此前为默认标题）
      const isFirstMessage = (existingConv?._count.messages ?? 0) === 0;
      const shouldRenameTitle =
        isFirstMessage &&
        (!existingConv?.title || existingConv.title === "新的对话") &&
        !!lastMessage;
      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          updatedAt: new Date(),
          ...(shouldRenameTitle && { title: lastMessage.slice(0, 30) }),
        },
      });
    }

    // Save user message to DB
    if (lastMessage) {
      await prisma.message.create({
        data: {
          conversationId,
          role: "user",
          content: lastMessage,
        },
      });
    }

    // RAG: 向量相似度检索
    let contextChunks: Array<{
      id: string;
      documentId: string;
      content: string;
      fileName: string;
      similarity: number;
    }> = [];
    if (mode === "rag" && lastMessage) {
      try {
        // 1. 将用户问题向量化
        const queryVector = await embeddings.embedQuery(lastMessage);
        const vectorStr = `[${queryVector.join(",")}]`;

        // 2. pgvector 相似度检索（cosine distance，<=> 操作符）
        const kbFilter = kbId
          ? Prisma.sql`AND dc."kbId" = ${kbId}`
          : Prisma.sql`AND d."userId" = ${user.id}`;

        contextChunks = await prisma.$queryRaw`
          SELECT
            dc.id,
            dc."documentId",
            dc.content,
            d."fileName",
            1 - (dc.embedding <=> ${vectorStr}::vector) AS similarity
          FROM "DocumentChunk" dc
          JOIN "Document" d ON d.id = dc."documentId"
          WHERE dc.embedding IS NOT NULL
            AND d."deletedAt" IS NULL
            AND d.status = 'completed'
            ${kbFilter}
          ORDER BY dc.embedding <=> ${vectorStr}::vector
          LIMIT 5
        `;
      } catch (err) {
        console.error("RAG 向量检索失败:", err);
        // 检索失败时继续，只是没有上下文
      }
    }

    const context = contextChunks
      .map(
        (chunk, index) =>
          `[${index + 1}] 来源：${chunk.fileName}\n${chunk.content}`,
      )
      .join("\n\n");

    const system =
      mode === "rag"
        ? contextChunks.length > 0
          ? `你是个人知识库 AI 助手。只基于给定上下文回答，并在相关句子后使用 [1]、[2] 这样的引用标记标注来源。如果上下文不足以回答问题，请明确说明。\n\n上下文:\n${context}`
          : "你是个人知识库 AI 助手。当前知识库中未检索到与问题相关的内容，请如实告知用户。"
        : "你是简洁、可靠的 AI 助手，回答要适合前端工程师项目演示。";

    if (process.env.DEEPSEEK_API_KEY) {
      const modelMessages = body.messages
        ? await convertToModelMessages(body.messages)
        : [{ role: "user" as const, content: lastMessage }];

      const result = streamText({
        model: deepseek("deepseek-v4-pro"),
        system,
        messages: modelMessages,
        onFinish: async ({ text }) => {
          // Save assistant message to DB after streaming completes
          const assistantContent = text || "";
          if (assistantContent && conversationId) {
            const message = await prisma.message.create({
              data: {
                conversationId,
                role: "assistant",
                content: assistantContent,
              },
            });
            // 创建引用记录
            if (contextChunks.length > 0) {
              await prisma.citation.createMany({
                data: contextChunks.map((chunk) => ({
                  messageId: message.id,
                  documentId: chunk.documentId,
                  chunkId: chunk.id,
                  quote: chunk.content.slice(0, 500), // 保存引用片段（截断）
                })),
              });
            }
            await prisma.conversation.update({
              where: { id: conversationId },
              data: {
                updatedAt: new Date(),
              },
            });
          }
        },
      });

      // Return the stream with conversationId in response header
      const response = result.toUIMessageStreamResponse();
      return response;
    }

    // Fallback when no API key
    const citations = contextChunks.length
      ? `\n\n引用来源：${contextChunks.map((c, i) => `[${i + 1}] ${c.fileName}`).join("；")}`
      : "";
    const fallbackText =
      mode === "rag"
        ? `我会按知识库上下文回答：${lastMessage || "你可以问我文档里的重点"}。当前检索先按 kbId 隔离，再在 pgvector chunk 表中召回 top_k 切片，最后拼接上下文生成答案。${citations}`
        : `这是自由聊天模式的演示回答：${lastMessage || "你好"}。配置 DEEPSEEK_API_KEY 后这里会直接走 DeepSeek 流式输出。`;

    // Save fallback assistant message
    if (conversationId) {
      await prisma.message.create({
        data: {
          conversationId,
          role: "assistant",
          content: fallbackText,
        },
      });
    }

    const response = fallbackStream(fallbackText);
    response.headers.set("X-Conversation-Id", conversationId);
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
