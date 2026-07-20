"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ArrowUpDown,
  Check,
  Clock,
  Database,
  FileText,
  Globe2,
  LayoutGrid,
  LayoutList,
  Loader2,
  Lock,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useAppStore } from "@/lib/app-store"
import {
  useCreateKnowledgeBaseMutation,
  useDocumentsQuery,
  useKnowledgeBasesQuery,
  useUpdateKnowledgeBaseMutation,
} from "@/lib/queries"
import type { KnowledgeBase } from "@/lib/types"
import { cn } from "@/lib/utils"

const PRESET_COLORS = ["#0f766e", "#2563eb", "#7c3aed", "#c2410c", "#be123c", "#4d7c0f"]

type SortKey = "updatedAt" | "name" | "documentCount" | "createdAt"

export default function KnowledgeBasePage() {
  const [keyword, setKeyword] = useState("")
  const [activeId, setActiveId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingKb, setEditingKb] = useState<KnowledgeBase | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeBase | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>("updatedAt")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  const setActiveKbId = useAppStore((state) => state.setActiveKbId)
  const { data: knowledgeBases = [], isLoading, isError, refetch } = useKnowledgeBasesQuery()
  const activeKb = knowledgeBases.find((kb) => kb.id === activeId) ?? null
  const { data: documents = [], isLoading: documentsLoading } = useDocumentsQuery(activeKb?.id)
  const createMutation = useCreateKnowledgeBaseMutation()
  const updateMutation = useUpdateKnowledgeBaseMutation()

  const visibleKbs = useMemo(() => {
    const normalized = keyword.trim().toLowerCase()
    let filtered = knowledgeBases
    if (normalized) {
      filtered = knowledgeBases.filter((kb) =>
        `${kb.name} ${kb.description ?? ""}`.toLowerCase().includes(normalized),
      )
    }
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "name": return a.name.localeCompare(b.name, "zh-CN")
        case "documentCount": return b.documentCount - a.documentCount
        case "createdAt": return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        default: return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      }
    })
  }, [knowledgeBases, keyword, sortKey])

  const totalDocuments = knowledgeBases.reduce((sum, kb) => sum + kb.documentCount, 0)
  const publicCount = knowledgeBases.filter((kb) => kb.isPublic).length
  const completedDocs = documents.filter((d) => d.status === "completed").length
  const processingDocs = documents.filter((d) => d.status === "processing").length
  const failedDocs = documents.filter((d) => d.status === "failed").length

  function selectKnowledgeBase(kb: KnowledgeBase) {
    setActiveId(kb.id)
    setActiveKbId(kb.id)
  }

  function openCreate() {
    setEditingKb(null)
    setDialogOpen(true)
  }

  function openEdit(kb: KnowledgeBase) {
    setEditingKb(kb)
    setDialogOpen(true)
  }

  function confirmDelete() {
    if (!deleteTarget) return
    updateMutation.mutate(
      { id: deleteTarget.id, action: "delete" },
      {
        onSuccess: () => {
          if (activeId === deleteTarget.id) setActiveId(null)
          toast.success("已移入回收站")
          setDeleteTarget(null)
        },
        onError: (error) => toast.error(error.message || "删除失败，请稍后重试"),
      },
    )
  }

  function handleSubmit(input: { name: string; description?: string; isPublic: boolean; color?: string }) {
    const mutation = editingKb ? updateMutation : createMutation
    const body = editingKb ? { id: editingKb.id, ...input } : input
    mutation.mutate(body as never, {
      onSuccess: (result) => {
        toast.success(editingKb ? "知识库已更新" : "知识库已创建")
        setDialogOpen(false)
        setEditingKb(null)
        if (!editingKb) setActiveId((result as KnowledgeBase).id)
      },
      onError: (error) => toast.error(error.message || "保存失败，请稍后重试"),
    })
  }

  return (
    <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <header className="flex flex-col gap-5 border-b pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            知识空间
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">知识库</h1>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            按主题组织资料，为检索、问答和知识图谱提供清晰的内容边界。
          </p>
        </div>
        <Button size="lg" onClick={openCreate} className="shadow-sm">
          <Plus data-icon="inline-start" />
          新建知识库
        </Button>
      </header>

      {/* 统计概览 - 卡片化设计 */}
      <section aria-label="知识库概览" className="grid grid-cols-3 gap-3">
        <StatCard icon={Database} label="知识库" value={knowledgeBases.length} accent="text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/30" />
        <StatCard icon={FileText} label="已收录文档" value={totalDocuments} accent="text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/30" />
        <StatCard icon={Globe2} label="公开空间" value={publicCount} accent="text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/30" />
      </section>

      {/* 搜索 + 排序 + 视图切换 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            className="h-10 pl-9 pr-9"
            placeholder="搜索名称或描述"
            aria-label="搜索知识库"
          />
          {keyword && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute right-1.5 top-1/2 -translate-y-1/2"
              onClick={() => setKeyword("")}
              aria-label="清除搜索"
            >
              <X />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">{visibleKbs.length} 个结果</p>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1.5">
                <ArrowUpDown className="size-3.5" />
                排序
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
                <DropdownMenuRadioItem value="updatedAt">最近更新</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="createdAt">创建时间</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name">名称</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="documentCount">文档数量</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="flex overflow-hidden rounded-lg border">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn("p-1.5 transition-colors", viewMode === "grid" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
              aria-label="网格视图"
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn("border-l p-1.5 transition-colors", viewMode === "list" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
              aria-label="列表视图"
            >
              <LayoutList className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <section className="grid min-h-0 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          {isLoading ? (
            <div className={cn("grid gap-3", viewMode === "grid" ? "md:grid-cols-2 2xl:grid-cols-3" : "grid-cols-1")}>
              {Array.from({ length: 6 }).map((_, index) => <KnowledgeBaseSkeleton key={index} />)}
            </div>
          ) : isError ? (
            <EmptyState
              icon={Database}
              title="知识库加载失败"
              description="当前无法读取数据，请检查连接后重试。"
              action={<Button variant="outline" onClick={() => refetch()}>重新加载</Button>}
            />
          ) : visibleKbs.length === 0 ? (
            <EmptyState
              icon={Database}
              title={keyword ? "没有匹配的知识库" : "从第一个知识库开始"}
              description={keyword ? "换一个关键词，或清除当前搜索。" : "创建主题空间后，即可上传文档并开始知识问答。"}
              action={keyword ? <Button variant="outline" onClick={() => setKeyword("")}>清除搜索</Button> : <Button onClick={openCreate}><Plus />新建知识库</Button>}
            />
          ) : viewMode === "grid" ? (
            <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {visibleKbs.map((kb) => (
                <KnowledgeBaseCard key={kb.id} kb={kb} selected={kb.id === activeId} onSelect={selectKnowledgeBase} onEdit={openEdit} onDelete={setDeleteTarget} />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {visibleKbs.map((kb) => (
                <KnowledgeBaseListItem key={kb.id} kb={kb} selected={kb.id === activeId} onSelect={selectKnowledgeBase} onEdit={openEdit} onDelete={setDeleteTarget} />
              ))}
            </div>
          )}
        </div>

        {/* 右侧详情面板 */}
        <aside className="h-fit border-l pl-0 xl:sticky xl:top-6 xl:pl-6">
          {activeKb ? (
            <div className="space-y-5">
              {/* 知识库信息 */}
              <div className="rounded-lg border bg-gradient-to-b from-muted/30 to-transparent p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-10 items-center justify-center rounded-lg border" style={{ backgroundColor: `${activeKb.color}15`, borderColor: `${activeKb.color}30` }}>
                      <Database className="size-5" style={{ color: activeKb.color }} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold">{activeKb.name}</h2>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        {activeKb.isPublic ? <><Globe2 className="size-3" />公开</> : <><Lock className="size-3" />私有</>}
                        <span>·</span>
                        <span>{activeKb.documentCount} 篇文档</span>
                      </div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="更多操作"><MoreHorizontal /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(activeKb)}><Pencil />编辑</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleteTarget(activeKb)}><Trash2 />移入回收站</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {activeKb.description && (
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{activeKb.description}</p>
                )}
              </div>

              {/* 文档处理状态 */}
              {activeKb.documentCount > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium">文档状态</h3>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <MiniStat label="可检索" value={completedDocs} color="bg-emerald-600" />
                    <MiniStat label="处理中" value={processingDocs} color="bg-amber-500" />
                    <MiniStat label="失败" value={failedDocs} color="bg-red-600" />
                  </div>
                </div>
              )}

              {/* 最近文档 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">最近文档</h3>
                  <span className="text-xs text-muted-foreground">{activeKb.documentCount} 篇</span>
                </div>
                {documentsLoading ? (
                  <div className="space-y-3 py-2"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div>
                ) : documents.length ? (
                  <div className="space-y-1">
                    {documents.slice(0, 5).map((doc) => (
                      <div key={doc.id} className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted/50">
                        <div className={cn("flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted/50",
                          doc.status === "completed" ? "text-emerald-700 dark:text-emerald-400" : doc.status === "failed" ? "text-red-700 dark:text-red-400" : "text-amber-700 dark:text-amber-400"
                        )}>
                          <FileText className="size-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{doc.fileName}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{doc.chunkCount} 个切片 · {formatFileSize(doc.fileSize)}</p>
                        </div>
                        <span className={cn("size-2 shrink-0 rounded-full", doc.status === "completed" ? "bg-emerald-600" : doc.status === "failed" ? "bg-destructive" : "bg-amber-500 animate-pulse")} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="my-2 rounded-lg border border-dashed px-4 py-7 text-center text-sm text-muted-foreground">
                    这个知识库还没有文档
                  </div>
                )}
              </div>

              {/* 快捷操作 */}
              <div className="grid gap-2 pt-1">
                <Button asChild onClick={() => setActiveKbId(activeKb.id)} className="w-full">
                  <Link href="/documents"><FileText />管理文档</Link>
                </Button>
                <Button asChild variant="outline" onClick={() => setActiveKbId(activeKb.id)} className="w-full">
                  <Link href="/chat"><MessageSquare />开始问答</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-lg border border-dashed px-8 text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-muted">
                <Database className="size-6 text-muted-foreground/60" />
              </div>
              <h2 className="mt-4 text-sm font-medium">选择一个知识库</h2>
              <p className="mt-1.5 max-w-[200px] text-sm leading-5 text-muted-foreground">查看关联文档，并快速进入管理或问答。</p>
            </div>
          )}
        </aside>
      </section>

      <KnowledgeBaseDialog
        key={`${editingKb?.id ?? "new"}-${dialogOpen}`}
        open={dialogOpen}
        knowledgeBase={editingKb}
        pending={createMutation.isPending || updateMutation.isPending}
        onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditingKb(null) }}
        onSubmit={handleSubmit}
      />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>将"{deleteTarget?.name}"移入回收站？</AlertDialogTitle>
            <AlertDialogDescription>其中的 {deleteTarget?.documentCount ?? 0} 篇文档将暂停参与检索，可在回收站中恢复。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={updateMutation.isPending} className="bg-destructive text-white hover:bg-destructive/90">
              {updateMutation.isPending && <Loader2 className="animate-spin" />}移入回收站
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}

/* 知识库卡片 - 网格视图 */
function KnowledgeBaseCard({ kb, selected, onSelect, onEdit, onDelete }: {
  kb: KnowledgeBase; selected: boolean; onSelect: (kb: KnowledgeBase) => void; onEdit: (kb: KnowledgeBase) => void; onDelete: (kb: KnowledgeBase) => void
}) {
  return (
    <article
      className={cn(
        "group relative min-h-52 overflow-hidden rounded-xl border bg-card transition-all duration-200",
        selected ? "border-foreground/25 shadow-sm ring-1 ring-foreground/10" : "hover:border-foreground/15 hover:shadow-sm",
      )}
    >
      <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: kb.color }} />
      <div className="flex h-full flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <button type="button" className="min-w-0 text-left" onClick={() => onSelect(kb)}>
            <div className="mb-3 flex size-10 items-center justify-center rounded-lg border transition-colors" style={{ backgroundColor: `${kb.color}10`, borderColor: `${kb.color}25` }}>
              <Database className="size-4.5" style={{ color: kb.color }} />
            </div>
            <h2 className="truncate text-base font-semibold tracking-tight">{kb.name}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {kb.isPublic ? "公开" : "私有"} · {formatRelativeTime(kb.updatedAt)}
            </p>
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="opacity-0 transition-opacity group-hover:opacity-100" aria-label={`${kb.name}的更多操作`}><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(kb)}><Pencil />编辑</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => onDelete(kb)}><Trash2 />移入回收站</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
          {kb.description || "尚未添加描述"}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary" className="gap-1 text-xs font-normal">
              <FileText className="size-3" />{kb.documentCount} 篇
            </Badge>
            {kb.isPublic && (
              <Badge variant="outline" className="gap-1 text-xs font-normal">
                <Globe2 className="size-3" />公开
              </Badge>
            )}
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant={selected ? "secondary" : "ghost"} size="icon-sm" onClick={() => onSelect(kb)} aria-label={`查看${kb.name}`}>
                <ArrowRight />
              </Button>
            </TooltipTrigger>
            <TooltipContent>查看详情</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </article>
  )
}

/* 知识库列表项 - 列表视图 */
function KnowledgeBaseListItem({ kb, selected, onSelect, onEdit, onDelete }: {
  kb: KnowledgeBase; selected: boolean; onSelect: (kb: KnowledgeBase) => void; onEdit: (kb: KnowledgeBase) => void; onDelete: (kb: KnowledgeBase) => void
}) {
  return (
    <article
      className={cn(
        "group relative flex items-center gap-4 rounded-xl border px-4 py-3 transition-all duration-200",
        selected ? "border-foreground/25 bg-muted/30 shadow-sm ring-1 ring-foreground/10" : "hover:border-foreground/15 hover:bg-muted/20",
      )}
    >
      <div className="absolute left-0 h-8 w-1 rounded-r" style={{ backgroundColor: kb.color }} />
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border" style={{ backgroundColor: `${kb.color}10`, borderColor: `${kb.color}25` }}>
        <Database className="size-4.5" style={{ color: kb.color }} />
      </div>
      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onSelect(kb)}>
        <div className="flex items-center gap-2">
          <h2 className="truncate text-sm font-semibold">{kb.name}</h2>
          {kb.isPublic ? <Badge variant="outline" className="text-[10px] font-normal"><Globe2 className="size-2.5" />公开</Badge> : null}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{kb.description || "尚未添加描述"}</p>
      </button>
      <div className="hidden items-center gap-4 sm:flex">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <FileText className="size-3.5" />{kb.documentCount} 篇
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" />{formatRelativeTime(kb.updatedAt)}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant={selected ? "secondary" : "ghost"} size="icon-sm" onClick={() => onSelect(kb)} aria-label={`查看${kb.name}`}>
              <ArrowRight />
            </Button>
          </TooltipTrigger>
          <TooltipContent>查看详情</TooltipContent>
        </Tooltip>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="opacity-0 transition-opacity group-hover:opacity-100" aria-label={`${kb.name}的更多操作`}><MoreHorizontal /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(kb)}><Pencil />编辑</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => onDelete(kb)}><Trash2 />移入回收站</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  )
}

function StatCard({ icon: Icon, label, value, accent }: { icon: typeof Database; label: string; value: number; accent: string }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/30">
      <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", accent)}>
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
      <span className={cn("size-2 rounded-full", color)} />
      <div>
        <p className="text-sm font-semibold tabular-nums">{value}</p>
        <p className="text-[10px] text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

function EmptyState({ icon: Icon, title, description, action }: { icon: typeof Database; title: string; description: string; action: React.ReactNode }) {
  return <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed px-6 text-center"><Icon className="size-9 text-muted-foreground/50" /><h2 className="mt-4 font-medium">{title}</h2><p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p><div className="mt-5">{action}</div></div>
}

function KnowledgeBaseSkeleton() {
  return <div className="min-h-52 rounded-xl border p-5"><Skeleton className="size-10 rounded-lg" /><Skeleton className="mt-4 h-5 w-1/2" /><Skeleton className="mt-3 h-4 w-full" /><Skeleton className="mt-2 h-4 w-2/3" /><Skeleton className="mt-8 h-4 w-1/3" /></div>
}

function KnowledgeBaseDialog({ open, knowledgeBase, pending, onOpenChange, onSubmit }: {
  open: boolean
  knowledgeBase: KnowledgeBase | null
  pending: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (input: { name: string; description?: string; isPublic: boolean; color?: string }) => void
}) {
  const [selectedColor, setSelectedColor] = useState(knowledgeBase?.color || PRESET_COLORS[0])
  const [isPublic, setIsPublic] = useState(knowledgeBase?.isPublic ?? false)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{knowledgeBase ? "编辑知识库" : "新建知识库"}</DialogTitle></DialogHeader>
        <form className="space-y-5" key={knowledgeBase?.id ?? "new"} onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          onSubmit({ name: String(form.get("name") || ""), description: String(form.get("description") || ""), isPublic, color: selectedColor })
        }}>
          <div className="space-y-2"><Label htmlFor="kb-name">名称</Label><Input id="kb-name" name="name" defaultValue={knowledgeBase?.name} placeholder="例如：产品研究" maxLength={40} autoFocus required /></div>
          <div className="space-y-2"><div className="flex justify-between"><Label htmlFor="kb-description">描述</Label><span className="text-xs text-muted-foreground">选填</span></div><Textarea id="kb-description" name="description" defaultValue={knowledgeBase?.description ?? ""} placeholder="这个知识库收录什么内容？" rows={3} maxLength={200} /></div>
          <fieldset className="space-y-2"><legend className="text-sm font-medium">识别色</legend><div className="flex flex-wrap gap-2">{PRESET_COLORS.map((color) => <button key={color} type="button" className="flex size-8 items-center justify-center rounded-md border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" style={{ backgroundColor: color }} onClick={() => setSelectedColor(color)} aria-label={`选择颜色 ${color}`}>{selectedColor === color && <Check className="size-4 text-white" />}</button>)}</div></fieldset>
          <div className="flex items-center justify-between rounded-lg border px-3 py-3"><div><Label htmlFor="kb-public">公开访问</Label><p className="mt-0.5 text-xs text-muted-foreground">允许通过公开链接查看内容</p></div><Switch id="kb-public" checked={isPublic} onCheckedChange={setIsPublic} /></div>
          <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button><Button type="submit" disabled={pending}>{pending && <Loader2 className="animate-spin" />}{knowledgeBase ? "保存更改" : "创建知识库"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function formatRelativeTime(dateStr: string) {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return "刚刚"
  if (diffMin < 60) return `${diffMin} 分钟前`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} 小时前`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 30) return `${diffDay} 天前`
  return new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric" }).format(date)
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
