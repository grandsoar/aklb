"use client"

import { FormEvent, useRef, useState } from "react"
import { Bot, Database, MessageSquare, Plus, SendHorizontal, User } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAppStore } from "@/lib/app-store"
import { useConversationsQuery, useCreateConversationMutation, useKnowledgeBasesQuery } from "@/lib/queries"

type Bubble = { id: string; role: "user" | "assistant"; content: string }

export default function ChatPage() {
  const [messages, setMessages] = useState<Bubble[]>([
    { id: "hello", role: "assistant", content: "选择知识库后提问，我会按 kbId 隔离检索切片并流式回答。" },
  ])
  const [streaming, setStreaming] = useState(false)
  const { chatMode, setChatMode, activeKbId, setActiveKbId } = useAppStore()
  const { data: kbs = [] } = useKnowledgeBasesQuery()
  const { data: conversations = [] } = useConversationsQuery()
  const createConversation = useCreateConversationMutation()
  const formRef = useRef<HTMLFormElement>(null)

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const prompt = String(form.get("prompt") || "").trim()
    if (!prompt || streaming) return

    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", content: prompt }])
    formRef.current?.reset()
    setStreaming(true)

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, mode: chatMode, kbId: activeKbId }),
      })
      if (!response.ok || !response.body) throw new Error("对话请求失败")

      const id = crypto.randomUUID()
      setMessages((current) => [...current, { id, role: "assistant", content: "" }])
      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        setMessages((current) => current.map((message) => (message.id === id ? { ...message, content: message.content + chunk } : message)))
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "发送失败")
    } finally {
      setStreaming(false)
    }
  }

  return (
    <main className="flex h-[calc(100vh-var(--header-height))] min-h-0 flex-1 overflow-hidden">
      <aside className="hidden w-72 shrink-0 border-r bg-background p-3 md:flex md:flex-col">
        <Button className="mb-3 justify-start gap-2" onClick={() => createConversation.mutate({ title: "新的对话", mode: chatMode, kbId: activeKbId })}>
          <Plus className="size-4" />
          新建会话
        </Button>
        <div className="space-y-2 overflow-y-auto">
          {conversations.map((conversation) => (
            <div key={conversation.id} className="rounded-md border p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium">{conversation.title}</p>
                <Badge variant="secondary" className="rounded-md">{conversation.mode === "rag" ? "RAG" : "自由"}</Badge>
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{conversation.preview}</p>
            </div>
          ))}
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold">聊天</h1>
            <p className="text-sm text-muted-foreground">自由聊天与基于知识库的 RAG 问答</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Tabs value={chatMode} onValueChange={(value) => setChatMode(value as "free" | "rag")}>
              <TabsList>
                <TabsTrigger value="rag">知识库问答</TabsTrigger>
                <TabsTrigger value="free">自由聊天</TabsTrigger>
              </TabsList>
            </Tabs>
            <Select value={activeKbId ?? "all"} onValueChange={(value) => setActiveKbId(value === "all" ? null : value)} disabled={chatMode === "free"}>
              <SelectTrigger className="sm:w-56"><SelectValue placeholder="选择知识库" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全量知识库</SelectItem>
                {kbs.map((kb) => <SelectItem key={kb.id} value={kb.id}>{kb.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              {message.role === "assistant" && <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-950"><Bot className="size-4" /></div>}
              <div className={`max-w-[760px] rounded-lg border p-4 text-sm leading-7 ${message.role === "user" ? "bg-primary text-primary-foreground" : "bg-card"}`}>
                {renderCitations(message.content)}
              </div>
              {message.role === "user" && <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-blue-100 text-blue-700 dark:bg-blue-950"><User className="size-4" /></div>}
            </div>
          ))}
          {streaming && <p className="px-12 text-xs text-muted-foreground">AI 正在流式生成...</p>}
        </div>

        <form ref={formRef} onSubmit={send} className="border-t p-4">
          <div className="flex gap-3">
            <Textarea name="prompt" className="min-h-20 resize-none" placeholder="输入你的问题，例如：RAG 查询流程怎么设计？" />
            <Button type="submit" size="icon" className="h-20 w-12 rounded-md" disabled={streaming} aria-label="发送">
              <SendHorizontal className="size-5" />
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Database className="size-3.5" />
            RAG 流程：查询向量化、pgvector top_k、kbId 过滤、上下文拼接、LLM 流式回答
            <MessageSquare className="ml-2 size-3.5" />
            API 使用 Vercel AI SDK
          </div>
        </form>
      </section>
    </main>
  )
}

function renderCitations(content: string) {
  const parts = content.split(/(\[\d+\])/g)
  return parts.map((part, index) => /^\[\d+\]$/.test(part) ? <button key={index} className="mx-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">{part}</button> : <span key={index}>{part}</span>)
}
