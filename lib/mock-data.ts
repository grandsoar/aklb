import type {
  Activity,
  ChatConversation,
  DocumentChunk,
  DocumentItem,
  GraphPayload,
  KnowledgeBase,
  TrashItem,
  User,
} from "@/lib/types"

const day = 24 * 60 * 60 * 1000
const iso = (offset: number) => new Date(Date.now() - offset * day).toISOString()
const id = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`

type DemoStore = {
  users: User[]
  knowledgeBases: KnowledgeBase[]
  documents: DocumentItem[]
  chunks: DocumentChunk[]
  conversations: ChatConversation[]
  activities: Activity[]
}

const globalForDemo = globalThis as typeof globalThis & { __aklbStore?: DemoStore }

function createInitialStore(): DemoStore {
  const users: User[] = [
    {
      id: "user_demo",
      email: "demo@aklb.dev",
      nickname: "前端工程师",
      avatarUrl: null,
      createdAt: iso(18),
    },
  ]

  const knowledgeBases: KnowledgeBase[] = [
    {
      id: "kb_frontend",
      name: "前端工程体系",
      description: "React、Next.js、性能优化和组件设计的个人沉淀。",
      isPublic: false,
      color: "#2563eb",
      documentCount: 2,
      createdAt: iso(16),
      updatedAt: iso(1),
      deletedAt: null,
    },
    {
      id: "kb_ai",
      name: "AI RAG 实践",
      description: "向量检索、提示词、切片策略和问答评测。",
      isPublic: true,
      color: "#059669",
      documentCount: 2,
      createdAt: iso(12),
      updatedAt: iso(0.5),
      deletedAt: null,
    },
    {
      id: "kb_archived",
      name: "旧项目资料",
      description: "已迁移的历史文档。",
      isPublic: false,
      color: "#7c3aed",
      documentCount: 1,
      createdAt: iso(40),
      updatedAt: iso(8),
      deletedAt: iso(2),
    },
  ]

  const documents: DocumentItem[] = [
    {
      id: "doc_next",
      kbId: "kb_frontend",
      kbName: "前端工程体系",
      title: "Next.js App Router 升级笔记",
      fileName: "next-app-router-notes.md",
      fileType: "md",
      fileSize: 18432,
      status: "completed",
      progress: 100,
      storageKey: "s3://aklb/docs/next-app-router-notes.md",
      parsedText: "App Router 将页面、布局和服务端数据获取收敛到 app 目录。Next 16 中 Middleware 改名为 Proxy，适合做乐观鉴权和重定向。",
      chunkCount: 12,
      chunks: [],
      createdAt: iso(9),
      updatedAt: iso(1),
      deletedAt: null,
    },
    {
      id: "doc_perf",
      kbId: "kb_frontend",
      kbName: "前端工程体系",
      title: "性能优化 checklist",
      fileName: "web-performance.csv",
      fileType: "csv",
      fileSize: 9320,
      status: "completed",
      progress: 100,
      storageKey: "s3://aklb/docs/web-performance.csv",
      parsedText: "核心指标包含 LCP、INP、CLS。优化路径包括图片尺寸、服务端渲染、缓存策略、代码拆分和交互延迟治理。",
      chunkCount: 7,
      chunks: [],
      createdAt: iso(7),
      updatedAt: iso(2),
      deletedAt: null,
    },
    {
      id: "doc_rag",
      kbId: "kb_ai",
      kbName: "AI RAG 实践",
      title: "RAG 查询流程",
      fileName: "rag-pipeline.pdf",
      fileType: "pdf",
      fileSize: 126_000,
      status: "completed",
      progress: 100,
      storageKey: "s3://aklb/docs/rag-pipeline.pdf",
      parsedText: "RAG 流程包括查询向量化、按 kbId 过滤 pgvector 相似切片、拼接上下文、调用 LLM 并返回引用来源。",
      chunkCount: 18,
      chunks: [],
      createdAt: iso(5),
      updatedAt: iso(0.5),
      deletedAt: null,
    },
    {
      id: "doc_parser",
      kbId: "kb_ai",
      kbName: "AI RAG 实践",
      title: "文档解析任务设计",
      fileName: "parser-worker.ts",
      fileType: "ts",
      fileSize: 24420,
      status: "processing",
      progress: 62,
      storageKey: "s3://aklb/docs/parser-worker.ts",
      parsedText: "上传后写入 Document 状态 processing，异步任务负责解析、清洗、切片、embedding 和图谱抽取。",
      chunkCount: 5,
      chunks: [],
      createdAt: iso(0.25),
      updatedAt: iso(0.1),
      deletedAt: null,
    },
    {
      id: "doc_deleted",
      kbId: "kb_archived",
      kbName: "旧项目资料",
      title: "旧版本 PRD",
      fileName: "legacy-prd.txt",
      fileType: "txt",
      fileSize: 8120,
      status: "completed",
      progress: 100,
      storageKey: "s3://aklb/docs/legacy-prd.txt",
      parsedText: "这是一份已经归档的旧版本需求。",
      chunkCount: 3,
      chunks: [],
      createdAt: iso(34),
      updatedAt: iso(3),
      deletedAt: iso(1),
    },
  ]

  const chunks: DocumentChunk[] = documents.flatMap((document) =>
    Array.from({ length: Math.min(document.chunkCount, 4) }).map((_, index) => ({
      id: `${document.id}_chunk_${index + 1}`,
      documentId: document.id,
      documentName: document.fileName,
      kbId: document.kbId,
      index: index + 1,
      content: `${document.parsedText} 片段 ${index + 1}：用于向量召回、引用展示和图谱抽取。`,
      tokenCount: 120 + index * 32,
      score: 0.92 - index * 0.06,
    }))
  )

  const conversations: ChatConversation[] = [
    {
      id: "chat_rag",
      title: "RAG 流程怎么落地？",
      mode: "rag",
      kbId: "kb_ai",
      kbName: "AI RAG 实践",
      preview: "需要先生成查询向量，再按 kbId 做隔离检索。",
      messageCount: 6,
      createdAt: iso(2),
      updatedAt: iso(0.2),
      deletedAt: null,
    },
    {
      id: "chat_free",
      title: "简历项目亮点",
      mode: "free",
      kbId: null,
      kbName: null,
      preview: "可以强调全栈链路、流式问答、软删除和图谱可视化。",
      messageCount: 4,
      createdAt: iso(3),
      updatedAt: iso(1.5),
      deletedAt: null,
    },
  ]

  const activities: Activity[] = [
    { id: "act_1", type: "document", title: "上传文档", description: "parser-worker.ts 正在解析并生成向量", createdAt: iso(0.1) },
    { id: "act_2", type: "chat", title: "最近问答", description: "RAG 流程怎么落地？", createdAt: iso(0.2) },
    { id: "act_3", type: "knowledge-base", title: "更新知识库", description: "AI RAG 实践新增 2 个文档切片", createdAt: iso(0.5) },
  ]

  return { users, knowledgeBases, documents, chunks, conversations, activities }
}

export const store = globalForDemo.__aklbStore ?? (globalForDemo.__aklbStore = createInitialStore())

export function upsertUser(email: string, nickname: string): User {
  const existing = store.users.find((user) => user.email === email)
  if (existing) return existing

  const user: User = {
    id: id("user"),
    email,
    nickname,
    avatarUrl: null,
    createdAt: new Date().toISOString(),
  }
  store.users.push(user)
  return user
}

export function findOrCreateLoginUser(email: string): User {
  return upsertUser(email, email.split("@")[0] || "知识库用户")
}

export function activeKnowledgeBases() {
  return store.knowledgeBases
    .filter((kb) => !kb.deletedAt)
    .map((kb) => ({
      ...kb,
      documentCount: store.documents.filter((doc) => doc.kbId === kb.id && !doc.deletedAt).length,
    }))
    .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt))
}

export function activeDocuments(kbId?: string, search?: string) {
  const keyword = search?.trim().toLowerCase()
  return store.documents
    .filter((doc) => !doc.deletedAt)
    .filter((doc) => !kbId || doc.kbId === kbId)
    .filter((doc) => !keyword || `${doc.fileName} ${doc.title} ${doc.parsedText}`.toLowerCase().includes(keyword))
    .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt))
}

export function createKnowledgeBase(input: { name: string; description?: string; isPublic: boolean }) {
  const now = new Date().toISOString()
  const palette = ["#2563eb", "#059669", "#d97706", "#dc2626", "#7c3aed"]
  const kb: KnowledgeBase = {
    id: id("kb"),
    name: input.name,
    description: input.description || null,
    isPublic: input.isPublic,
    color: palette[store.knowledgeBases.length % palette.length],
    documentCount: 0,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  store.knowledgeBases.unshift(kb)
  store.activities.unshift({ id: id("act"), type: "knowledge-base", title: "创建知识库", description: input.name, createdAt: now })
  return kb
}

export function updateKnowledgeBase(input: { id: string; name?: string; description?: string; isPublic?: boolean; action?: "delete" | "restore" }) {
  const kb = store.knowledgeBases.find((item) => item.id === input.id)
  if (!kb) throw new Error("知识库不存在")
  if (input.action === "delete") kb.deletedAt = new Date().toISOString()
  if (input.action === "restore") kb.deletedAt = null
  if (input.name !== undefined) kb.name = input.name
  if (input.description !== undefined) kb.description = input.description
  if (input.isPublic !== undefined) kb.isPublic = input.isPublic
  kb.updatedAt = new Date().toISOString()
  return kb
}

export function createDocument(input: { kbId: string; fileName: string; fileType: string; fileSize: number }) {
  const kb = store.knowledgeBases.find((item) => item.id === input.kbId && !item.deletedAt)
  if (!kb) throw new Error("请选择有效知识库")
  const now = new Date().toISOString()
  const document: DocumentItem = {
    id: id("doc"),
    kbId: kb.id,
    kbName: kb.name,
    title: input.fileName.replace(/\.[^.]+$/, ""),
    fileName: input.fileName,
    fileType: input.fileType,
    fileSize: input.fileSize,
    status: "processing",
    progress: 18,
    storageKey: `s3://aklb/docs/${input.fileName}`,
    parsedText: "文件已上传至对象存储，后台任务正在执行文本解析、清洗、切片和 embedding。",
    chunkCount: 0,
    chunks: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  store.documents.unshift(document)
  store.activities.unshift({ id: id("act"), type: "document", title: "上传文档", description: input.fileName, createdAt: now })
  return document
}

export function updateDocument(input: { id: string; action?: "delete" | "restore" | "purge" }) {
  const index = store.documents.findIndex((doc) => doc.id === input.id)
  if (index === -1) throw new Error("文档不存在")
  if (input.action === "purge") {
    store.documents.splice(index, 1)
    return { ok: true }
  }
  const doc = store.documents[index]
  doc.deletedAt = input.action === "restore" ? null : new Date().toISOString()
  doc.updatedAt = new Date().toISOString()
  return doc
}

export function createConversation(input: { title: string; mode: "free" | "rag"; kbId?: string | null }) {
  const kb = input.kbId ? store.knowledgeBases.find((item) => item.id === input.kbId) : null
  const now = new Date().toISOString()
  const conversation: ChatConversation = {
    id: id("chat"),
    title: input.title,
    mode: input.mode,
    kbId: kb?.id ?? null,
    kbName: kb?.name ?? null,
    preview: "新会话已创建，等待第一条消息。",
    messageCount: 0,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  store.conversations.unshift(conversation)
  return conversation
}

export function graphPayload(kbId?: string): GraphPayload {
  const docs = activeDocuments(kbId)
  const nodes = [
    { id: "n_rag", label: "RAG", type: "concept" as const, documentCount: 2 },
    { id: "n_pgvector", label: "pgvector", type: "entity" as const, documentCount: 2 },
    { id: "n_next", label: "Next.js", type: "topic" as const, documentCount: 1 },
    { id: "n_pipeline", label: "异步处理", type: "concept" as const, documentCount: 2 },
    ...docs.slice(0, 4).map((doc) => ({ id: doc.id, label: doc.fileName, type: "document" as const, documentCount: 1 })),
  ]
  const edges = [
    { id: "e1", source: "n_rag", target: "n_pgvector", label: "向量检索", weight: 3 },
    { id: "e2", source: "n_rag", target: "n_pipeline", label: "依赖", weight: 2 },
    { id: "e3", source: "n_next", target: "n_pipeline", label: "承载", weight: 1 },
    ...docs.slice(0, 4).map((doc, index) => ({ id: `ed_${doc.id}`, source: doc.id, target: index % 2 ? "n_pipeline" : "n_rag", label: "抽取自", weight: 1 })),
  ]
  return { nodes, edges }
}

export function trashItems(): TrashItem[] {
  const items = [
    ...store.knowledgeBases.filter((item) => item.deletedAt).map((kb) => ({
      id: kb.id,
      type: "knowledge-base" as const,
      name: kb.name,
      deletedAt: kb.deletedAt!,
      meta: `${kb.documentCount} 篇文档`,
    })),
    ...store.documents.filter((item) => item.deletedAt).map((doc) => ({
      id: doc.id,
      type: "document" as const,
      name: doc.fileName,
      deletedAt: doc.deletedAt!,
      meta: doc.kbName,
    })),
    ...store.conversations.filter((item) => item.deletedAt).map((chat) => ({
      id: chat.id,
      type: "conversation" as const,
      name: chat.title,
      deletedAt: chat.deletedAt!,
      meta: chat.mode === "rag" ? "知识库问答" : "自由聊天",
    })),
  ]

  return items.map((item) => {
    const elapsed = Math.floor((Date.now() - new Date(item.deletedAt).getTime()) / day)
    return { ...item, daysLeft: Math.max(0, 30 - elapsed) }
  })
}

export function restoreOrPurgeTrash(input: { id: string; type: TrashItem["type"]; action: "restore" | "purge" }) {
  if (input.type === "knowledge-base") {
    const kb = store.knowledgeBases.find((item) => item.id === input.id)
    if (!kb) throw new Error("条目不存在")
    if (input.action === "purge") {
      store.knowledgeBases = store.knowledgeBases.filter((item) => item.id !== input.id)
      store.documents = store.documents.filter((doc) => doc.kbId !== input.id)
    } else {
      kb.deletedAt = null
    }
  }

  if (input.type === "document") {
    const result = updateDocument({ id: input.id, action: input.action === "purge" ? "purge" : "restore" })
    if (!("ok" in result)) result.deletedAt = null
  }

  if (input.type === "conversation") {
    const chat = store.conversations.find((item) => item.id === input.id)
    if (!chat) throw new Error("条目不存在")
    if (input.action === "purge") {
      store.conversations = store.conversations.filter((item) => item.id !== input.id)
    } else {
      chat.deletedAt = null
    }
  }

  return { ok: true as const }
}
