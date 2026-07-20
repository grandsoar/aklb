export type User = {
  id: string
  email: string
  nickname: string
  avatarUrl?: string | null
  createdAt: string
}

export type DashboardStats = {
  knowledgeBases: number
  documents: number
  conversations: number
  trashItems: number
}

export type Activity = {
  id: string
  type: "document" | "chat" | "knowledge-base" | "system"
  title: string
  description: string
  createdAt: string
}

export type DashboardOverview = {
  stats: DashboardStats
  documentStatus: {
    processing: number
    completed: number
    failed: number
  }
  activities: Activity[]
  recentChats: ChatConversation[]
}

export type KnowledgeBase = {
  id: string
  name: string
  description: string | null
  isPublic: boolean
  color: string
  documentCount: number
  updatedAt: string
  createdAt: string
  deletedAt: string | null
}

export type DocumentStatus = "processing" | "completed" | "failed"

export type DocumentItem = {
  id: string
  kbId: string
  kbName: string
  title: string
  fileName: string
  fileType: string
  fileSize: number
  status: DocumentStatus
  progress: number
  storageKey: string
  url?: string
  parsedText: string | null
  errorMessage?: string | null
  chunkCount: number
  chunks: DocumentChunk[]
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export type DocumentChunk = {
  id: string
  documentId: string
  documentName: string
  kbId: string
  index: number
  content: string
  tokenCount: number
  score?: number
}

export type ChatConversation = {
  id: string
  title: string
  mode: "free" | "rag"
  kbId: string | null
  kbName: string | null
  preview: string
  messageCount: number
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export type ChatMessage = {
  id: string
  conversationId: string
  role: "user" | "assistant"
  content: string
  citations: Citation[]
  createdAt: string
}

export type Citation = {
  id: string
  documentId: string
  documentName: string
  chunkId: string
  quote: string
}

export type GraphNode = {
  id: string
  label: string
  type: "concept" | "document" | "entity" | "topic"
  documentCount: number
}

export type GraphEdge = {
  id: string
  source: string
  target: string
  label: string
  weight: number
}

export type GraphPayload = {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export type TrashItem = {
  id: string
  type: "knowledge-base" | "document" | "conversation"
  name: string
  deletedAt: string
  daysLeft: number
  meta: string
}
