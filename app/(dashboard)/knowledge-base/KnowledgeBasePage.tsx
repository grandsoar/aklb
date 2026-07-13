"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Database, FileText, Loader2, MessageSquare, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAppStore } from "@/lib/app-store"
import { useCreateKnowledgeBaseMutation, useDocumentsQuery, useKnowledgeBasesQuery, useUpdateKnowledgeBaseMutation } from "@/lib/queries"
import type { KnowledgeBase } from "@/lib/types"

export default function KnowledgeBasePage() {
  const [keyword, setKeyword] = useState("")
  const [activeKb, setActiveKb] = useState<KnowledgeBase | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingKb, setEditingKb] = useState<KnowledgeBase | null>(null)
  const setActiveKbId = useAppStore((state) => state.setActiveKbId)
  const { data: knowledgeBases = [], isLoading } = useKnowledgeBasesQuery()
  const { data: documents = [] } = useDocumentsQuery(activeKb?.id)
  const createMutation = useCreateKnowledgeBaseMutation()
  const updateMutation = useUpdateKnowledgeBaseMutation()

  const visibleKbs = useMemo(
    () => knowledgeBases.filter((kb) => `${kb.name} ${kb.description ?? ""}`.toLowerCase().includes(keyword.toLowerCase())),
    [knowledgeBases, keyword]
  )

  function openEdit(kb: KnowledgeBase) {
    setEditingKb(kb)
    setDialogOpen(true)
  }

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">知识库</h1>
          <p className="text-sm text-muted-foreground">知识集合容器，负责文档分类与 RAG 向量隔离</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9 sm:w-72" placeholder="搜索知识库" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
          </div>
          <Button className="gap-2" onClick={() => { setEditingKb(null); setDialogOpen(true) }}>
            <Plus className="size-4" />
            新建知识库
          </Button>
        </div>
      </div>

      <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, index) => <Card key={index} className="h-44 animate-pulse rounded-lg bg-muted/40" />)
          ) : (
            visibleKbs.map((kb) => (
              <Card key={kb.id} className="rounded-lg transition-shadow hover:shadow-md">
                <div className="h-1.5 rounded-t-lg" style={{ backgroundColor: kb.color }} />
                <CardHeader className="gap-3 pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                        <Database className="size-5" style={{ color: kb.color }} />
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{kb.name}</CardTitle>
                        <CardDescription>{kb.documentCount} 篇文档</CardDescription>
                      </div>
                    </div>
                    <Badge variant={kb.isPublic ? "default" : "secondary"} className="rounded-md">{kb.isPublic ? "公开" : "私有"}</Badge>
                  </div>
                  <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">{kb.description || "暂无描述"}</p>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-2">
                  <Button variant="outline" size="sm" className="gap-2 rounded-md" onClick={() => { setActiveKb(kb); setActiveKbId(kb.id) }}>
                    <FileText className="size-4" />
                    查看文档
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="rounded-md" onClick={() => openEdit(kb)} aria-label="编辑知识库">
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-md text-destructive hover:text-destructive"
                      aria-label="删除知识库"
                      onClick={() => updateMutation.mutate({ id: kb.id, action: "delete" }, { onSuccess: () => toast.success("已移入回收站") })}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <Card className="h-fit rounded-lg">
          <CardHeader>
            <CardTitle>{activeKb?.name || "知识库详情"}</CardTitle>
            <CardDescription>{activeKb ? "关联文档列表与快捷问答入口" : "选择左侧知识库查看详情"}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeKb ? (
              <>
                <div className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
                  Document.kbId = <span className="font-mono text-foreground">{activeKb.id}</span>，向量检索按此字段过滤。
                </div>
                <div className="space-y-2">
                  {documents.slice(0, 5).map((doc) => (
                    <div key={doc.id} className="rounded-md border p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate font-medium">{doc.fileName}</p>
                        <Badge variant="outline" className="rounded-md">{doc.status}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{doc.chunkCount} 个切片 · {Math.round(doc.fileSize / 1024)} KB</p>
                    </div>
                  ))}
                </div>
                <Button asChild className="w-full gap-2">
                  <Link href="/chat">
                    <MessageSquare className="size-4" />
                    基于此知识库聊天
                  </Link>
                </Button>
              </>
            ) : (
              <div className="flex min-h-52 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">还没有选择知识库</div>
            )}
          </CardContent>
        </Card>
      </section>

      <KnowledgeBaseDialog
        open={dialogOpen}
        knowledgeBase={editingKb}
        pending={createMutation.isPending || updateMutation.isPending}
        onOpenChange={setDialogOpen}
        onSubmit={(input) => {
          if (editingKb) {
            updateMutation.mutate({ id: editingKb.id, ...input }, { onSuccess: () => { toast.success("知识库已更新"); setDialogOpen(false) } })
          } else {
            createMutation.mutate(input, { onSuccess: () => { toast.success("知识库已创建"); setDialogOpen(false) } })
          }
        }}
      />
    </main>
  )
}

function KnowledgeBaseDialog({
  open,
  knowledgeBase,
  pending,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  knowledgeBase: KnowledgeBase | null
  pending: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (input: { name: string; description?: string; isPublic: boolean }) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-lg">
        <DialogHeader>
          <DialogTitle>{knowledgeBase ? "编辑知识库" : "新建知识库"}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            onSubmit({
              name: String(form.get("name") || ""),
              description: String(form.get("description") || ""),
              isPublic: form.get("isPublic") === "on",
            })
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="kb-name">名称</Label>
            <Input id="kb-name" name="name" defaultValue={knowledgeBase?.name} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kb-description">描述</Label>
            <Textarea id="kb-description" name="description" defaultValue={knowledgeBase?.description ?? ""} rows={3} />
          </div>
          <div className="flex items-center justify-between rounded-md border p-3">
            <Label htmlFor="kb-public">公开知识库</Label>
            <Switch id="kb-public" name="isPublic" defaultChecked={knowledgeBase?.isPublic ?? false} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
            <Button type="submit" disabled={pending} className="gap-2">
              {pending && <Loader2 className="size-4 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
