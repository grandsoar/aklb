"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { apiClient } from "@/lib/api-client"
import type {
  ChatConversation,
  ChatMessage,
  DashboardOverview,
  DocumentItem,
  GraphPayload,
  KnowledgeBase,
  TrashItem,
  User,
} from "@/lib/types"

export const queryKeys = {
  me: ["me"] as const,
  dashboard: ["dashboard"] as const,
  knowledgeBases: ["knowledge-bases"] as const,
  documents: (kbId?: string, search?: string) => ["documents", kbId ?? "all", search ?? ""] as const,
  conversations: ["conversations"] as const,
  graph: (kbId?: string) => ["graph", kbId ?? "all"] as const,
  trash: ["trash"] as const,
}

export function useMeQuery() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => apiClient<User>("/api/auth/me"),
    retry: false,
  })
}

export function useDashboardQuery() {
  return useQuery({ queryKey: queryKeys.dashboard, queryFn: () => apiClient<DashboardOverview>("/api/dashboard") })
}

export function useKnowledgeBasesQuery() {
  return useQuery({ queryKey: queryKeys.knowledgeBases, queryFn: () => apiClient<KnowledgeBase[]>("/api/knowledge-bases") })
}

export function useCreateKnowledgeBaseMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { name: string; description?: string; isPublic: boolean; color?: string }) =>
      apiClient<KnowledgeBase>("/api/knowledge-bases", { method: "POST", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.knowledgeBases })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useUpdateKnowledgeBaseMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { id: string; name?: string; description?: string; isPublic?: boolean; color?: string; action?: "delete" | "restore" }) =>
      apiClient<KnowledgeBase>("/api/knowledge-bases", { method: "PATCH", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.knowledgeBases })
      queryClient.invalidateQueries({ queryKey: queryKeys.trash })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useDocumentsQuery(kbId?: string, search?: string) {
  const params = new URLSearchParams()
  if (kbId && kbId !== "all") params.set("kbId", kbId)
  if (search) params.set("search", search)
  const suffix = params.toString() ? `?${params.toString()}` : ""
  return useQuery({
    queryKey: queryKeys.documents(kbId, search),
    queryFn: () => apiClient<DocumentItem[]>(`/api/documents${suffix}`),
    refetchInterval: (query) =>
      query.state.data?.some((document) => document.status === "processing") ? 3_000 : false,
  })
}

export function useCreateDocumentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { kbId: string; fileName: string; fileType: string; fileSize: number, storageKey: string }) =>
      apiClient<DocumentItem>("/api/documents", { method: "POST", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      queryClient.invalidateQueries({ queryKey: queryKeys.knowledgeBases })
    },
  })
}

export function useDeleteDocumentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { id: string; action?: "delete" | "restore" | "purge" }) =>
      apiClient<DocumentItem | { ok: true }>("/api/documents", { method: "PATCH", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.trash })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useConversationsQuery() {
  return useQuery({ queryKey: queryKeys.conversations, queryFn: () => apiClient<ChatConversation[]>("/api/chat/conversations") })
}

export function useCreateConversationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { title: string; mode: "free" | "rag"; kbId?: string | null }) =>
      apiClient<ChatConversation>("/api/chat/conversations", { method: "POST", body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.conversations }),
  })
}

export function useDeleteConversationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { id: string; action: "delete" | "restore" }) =>
      apiClient<{ ok: true }>("/api/chat/conversations", { method: "PATCH", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations })
      queryClient.invalidateQueries({ queryKey: queryKeys.trash })
    },
  })
}

export function useMessagesQuery(conversationId: string | null) {
  return useQuery({
    queryKey: ["messages", conversationId ?? "none"],
    queryFn: () => apiClient<ChatMessage[]>(`/api/chat/messages?conversationId=${conversationId}`),
    enabled: !!conversationId,
  })
}

export function useGraphQuery(kbId?: string) {
  const suffix = kbId && kbId !== "all" ? `?kbId=${encodeURIComponent(kbId)}` : ""
  return useQuery({ queryKey: queryKeys.graph(kbId), queryFn: () => apiClient<GraphPayload>(`/api/graph${suffix}`) })
}

export function useTrashQuery() {
  return useQuery({ queryKey: queryKeys.trash, queryFn: () => apiClient<TrashItem[]>("/api/recycle-bin") })
}

export function useRestoreTrashMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { id: string; type: TrashItem["type"]; action: "restore" | "purge" }) =>
      apiClient<{ ok: true }>("/api/recycle-bin", { method: "PATCH", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.trash })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      queryClient.invalidateQueries({ queryKey: queryKeys.knowledgeBases })
      queryClient.invalidateQueries({ queryKey: ["documents"] })
    },
  })
}
