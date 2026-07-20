"use client"

import { useMemo, useRef, useState } from "react"
import { AlertCircle, FileSearch, FileUp, Loader2, Search, X } from "lucide-react"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Segmented } from "@animui/components"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDebounce } from "@/hooks/use-debounce"
import { useAppStore } from "@/lib/app-store"
import { useCreateDocumentMutation, useDeleteDocumentMutation, useDocumentsQuery, useKnowledgeBasesQuery } from "@/lib/queries"
import type { DocumentItem, DocumentStatus } from "@/lib/types"
import { uploadFileToOSS } from "@/lib/upload-oss"
import { cn } from "@/lib/utils"
import DocumentsTable, { DocumentIcon, DocumentStatus as StatusBadge, formatFileSize } from "./DocumentsTable"

const ACCEPTED_EXTENSIONS = ["pdf", "txt", "csv", "md", "js", "ts", "py", "java"]
const ACCEPT = ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(",")
type StatusFilter = "all" | DocumentStatus

export default function DocumentsPage() {
  const storedKbId = useAppStore((state) => state.activeKbId)
  const [kbId, setKbId] = useState(storedKbId ?? "all")
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<StatusFilter>("all")
  const [preview, setPreview] = useState<DocumentItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadKbId, setUploadKbId] = useState(storedKbId ?? "")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const debouncedSearch = useDebounce(search, 350)

  const { data: kbs = [], isLoading: kbsLoading } = useKnowledgeBasesQuery()
  const { data: documents = [], isLoading, isError, refetch } = useDocumentsQuery(kbId, debouncedSearch)
  const uploadMutation = useCreateDocumentMutation()
  const deleteMutation = useDeleteDocumentMutation()

  const visibleDocuments = useMemo(
    () => status === "all" ? documents : documents.filter((document) => document.status === status),
    [documents, status],
  )
  const completedCount = documents.filter((document) => document.status === "completed").length
  const processingCount = documents.filter((document) => document.status === "processing").length
  const failedCount = documents.filter((document) => document.status === "failed").length

  function chooseFile(file?: File) {
    if (!file) return
    const extension = file.name.split(".").pop()?.toLowerCase() || ""
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      toast.error(`不支持 .${extension || "未知"} 格式`)
      return
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("单个文件不能超过 25 MB")
      return
    }
    setSelectedFile(file)
  }

  function openUpload() {
    setUploadKbId(storedKbId || (kbId !== "all" ? kbId : ""))
    setSelectedFile(null)
    setUploadOpen(true)
  }

  async function submitUpload(event: React.FormEvent) {
    event.preventDefault()
    if (!uploadKbId) return toast.error("请选择目标知识库")
    if (!selectedFile) return toast.error("请选择要上传的文件")

    try {
      const { ossKey } = await uploadFileToOSS(selectedFile)
      const extension = selectedFile.name.split(".").pop()?.toLowerCase() || "txt"
      await uploadMutation.mutateAsync({ kbId: uploadKbId, fileName: selectedFile.name, fileType: extension, fileSize: selectedFile.size, storageKey: ossKey })
      toast.success("文档已加入处理队列")
      setUploadOpen(false)
      setSelectedFile(null)
      if (kbId === "all" || kbId === uploadKbId) refetch()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "上传失败，请稍后重试")
    }
  }

  function confirmDelete() {
    if (!deleteTarget) return
    deleteMutation.mutate(
      { id: deleteTarget.id, action: "delete" },
      {
        onSuccess: () => { toast.success("文档已移入回收站"); setDeleteTarget(null); if (preview?.id === deleteTarget.id) setPreview(null) },
        onError: (error) => toast.error(error.message || "删除失败，请稍后重试"),
      },
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <header className="flex flex-col gap-5 border-b pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground"><span className="size-1.5 rounded-full bg-emerald-600" />内容管道</div>
          <h1 className="text-2xl font-semibold tracking-tight">文档</h1>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">集中管理资料的上传、解析和切片状态，确认哪些内容已可参与检索。</p>
        </div>
        <Button size="lg" onClick={openUpload} disabled={!kbs.length || kbsLoading} className="shadow-sm">
          <FileUp />
          上传文档
        </Button>
      </header>

      {!kbsLoading && kbs.length === 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="flex items-center gap-2"><AlertCircle className="size-4" />需要先创建知识库，文档才能拥有明确的检索边界。</span>
          <Button asChild variant="outline" size="sm"><a href="/knowledge-base">创建知识库</a></Button>
        </div>
      )}

      {/* 统计概览 - 卡片化设计 */}
      <section aria-label="文档概览" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="当前结果" value={documents.length} />
        <StatCard label="可检索" value={completedCount} tone="success" />
        <StatCard label="处理中" value={processingCount} tone="warning" />
        <StatCard label="需处理" value={failedCount} tone="danger" />
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex w-full flex-col gap-2 sm:flex-row xl:max-w-2xl">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 pl-9 pr-9" placeholder="搜索文件名" aria-label="搜索文档" />
              {search && <Button variant="ghost" size="icon-sm" className="absolute right-1.5 top-1/2 -translate-y-1/2" onClick={() => setSearch("")} aria-label="清除搜索"><X /></Button>}
            </div>
            <Select value={kbId} onValueChange={setKbId}><SelectTrigger className="h-10 sm:w-56"><SelectValue placeholder="选择知识库" /></SelectTrigger><SelectContent><SelectItem value="all">全部知识库</SelectItem>{kbs.map((kb) => <SelectItem key={kb.id} value={kb.id}>{kb.name}</SelectItem>)}</SelectContent></Select>
          </div>
          <Segmented value={status} onChange={setStatus} options={[{ value: "all", label: "全部" }, { value: "completed", label: "可检索" }, { value: "processing", label: "处理中" }, { value: "failed", label: "失败" }]}/>
          {/* <div className="flex overflow-x-auto rounded-lg border p-1" role="group" aria-label="按处理状态筛选">
            {([{ value: "all", label: "全部" }, { value: "completed", label: "可检索" }, { value: "processing", label: "处理中" }, { value: "failed", label: "失败" }] as const).map((item) => <button key={item.value} type="button" onClick={() => setStatus(item.value)} className={cn("h-8 whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors", status === item.value ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>{item.label}</button>)}
          </div> */}
        </div>

        {isLoading ? (
          <div className="space-y-2 rounded-lg border p-4">{Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-14" />)}</div>
        ) : isError ? (
          <EmptyState icon={AlertCircle} title="文档加载失败" description="当前无法读取文档列表，请检查连接后重试。" action={<Button variant="outline" onClick={() => refetch()}>重新加载</Button>} />
        ) : visibleDocuments.length === 0 ? (
          <EmptyState icon={FileSearch} title={search || status !== "all" || kbId !== "all" ? "没有符合条件的文档" : "还没有上传文档"} description={search || status !== "all" || kbId !== "all" ? "调整搜索词或筛选条件后再试。" : "上传 PDF、Markdown、文本、表格或代码文件，系统会自动解析并建立索引。"} action={search || status !== "all" || kbId !== "all" ? <Button variant="outline" onClick={() => { setSearch(""); setStatus("all"); setKbId("all") }}>清除筛选</Button> : <Button onClick={openUpload} disabled={!kbs.length}><FileUp />上传文档</Button>} />
        ) : (
          <DocumentsTable data={visibleDocuments} onPreview={setPreview} onDelete={setDeleteTarget} />
        )}
      </section>

      {/* 上传对话框 */}
      <Dialog open={uploadOpen} onOpenChange={(open) => !uploadMutation.isPending && setUploadOpen(open)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>上传文档</DialogTitle>
          </DialogHeader>
          <form className="space-y-5" onSubmit={submitUpload}>
            <div className="space-y-2">
              <Label>目标知识库</Label>
              <Select value={uploadKbId} onValueChange={setUploadKbId}>
                <SelectTrigger><SelectValue placeholder="选择文档所属的知识库" /></SelectTrigger>
                <SelectContent>{kbs.map((kb) => <SelectItem key={kb.id} value={kb.id}>{kb.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>文件</Label>
              <button
                type="button"
                className={cn(
                  "flex min-h-44 w-full flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 text-center transition-all",
                  dragging ? "border-primary bg-primary/5" : "hover:border-muted-foreground/50 hover:bg-muted/30"
                )}
                onClick={() => fileInputRef.current?.click()}
                onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files[0]) }}
              >
                <input ref={fileInputRef} type="file" accept={ACCEPT} className="sr-only" onChange={(event) => chooseFile(event.target.files?.[0])} />
                {selectedFile ? (
                  <>
                    <DocumentIcon type={selectedFile.name.split(".").pop() || "txt"} />
                    <p className="mt-3 max-w-full truncate text-sm font-medium">{selectedFile.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatFileSize(selectedFile.size)} · 点击更换</p>
                  </>
                ) : (
                  <>
                    <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                      <FileUp className="size-5 text-muted-foreground" />
                    </div>
                    <p className="mt-3 text-sm font-medium">拖放文件到这里，或点击选择</p>
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">PDF、TXT、CSV、MD、JS、TS、PY、JAVA · 最大 25 MB</p>
                  </>
                )}
              </button>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)} disabled={uploadMutation.isPending}>取消</Button>
              <Button type="submit" disabled={!selectedFile || !uploadKbId || uploadMutation.isPending}>
                {uploadMutation.isPending && <Loader2 className="animate-spin" />}
                {uploadMutation.isPending ? "正在上传" : "上传并开始处理"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <DocumentPreview document={preview} onOpenChange={(open) => !open && setPreview(null)} />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{`将${deleteTarget?.fileName}移入回收站？`}</AlertDialogTitle>
            <AlertDialogDescription>文档将停止参与检索，已生成的切片也会被排除。你可以稍后从回收站恢复。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={deleteMutation.isPending} className="bg-destructive text-white hover:bg-destructive/90">
              {deleteMutation.isPending && <Loader2 className="animate-spin" />}移入回收站
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}

function DocumentPreview({ document, onOpenChange }: { document: DocumentItem | null; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={Boolean(document)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5">
          <div className="flex items-start gap-3 pr-8">
            {document && <DocumentIcon type={document.fileType} />}
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate">{document?.fileName}</SheetTitle>
              <SheetDescription className="mt-1 flex items-center gap-2">
                <span>{document?.kbName}</span>
                <span className="size-1 rounded-full bg-muted-foreground/40" />
                <span>{document ? formatFileSize(document.fileSize) : ""}</span>
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>
        {document && (
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {/* 元数据卡片 */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <MetaCard label="状态" value={<StatusBadge document={document} />} />
              <MetaCard label="切片" value={`${document.chunkCount} 个`} />
              <MetaCard label="格式" value={<Badge variant="outline">{document.fileType.toUpperCase()}</Badge>} />
            </div>

            {/* 错误提示 */}
            {document.status === "failed" && (
              <div className="mb-5 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-medium">文档处理失败</p>
                  <p className="mt-1 text-xs">{document.errorMessage || "处理服务未返回具体原因，请检查文件内容后重试。"}</p>
                </div>
              </div>
            )}

            {/* 处理中状态 */}
            {document.status === "processing" ? (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed text-center">
                <Loader2 className="size-8 animate-spin text-amber-600" />
                <p className="mt-4 text-sm font-medium">正在解析和建立索引</p>
                <p className="mt-1 text-xs text-muted-foreground">当前进度 {document.progress}%</p>
              </div>
            ) : (
              <Tabs defaultValue="text">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="text">解析文本</TabsTrigger>
                  <TabsTrigger value="chunks">切片 {document.chunkCount}</TabsTrigger>
                </TabsList>
                <TabsContent value="text" className="mt-4">
                  <div className="whitespace-pre-wrap break-words rounded-lg border bg-muted/20 p-4 text-sm leading-7">
                    {document.parsedText || "暂无可预览的解析文本。"}
                  </div>
                </TabsContent>
                <TabsContent value="chunks" className="mt-4 space-y-3">
                  {document.chunks.length ? (
                    document.chunks.map((chunk) => (
                      <article key={chunk.id} className="rounded-lg border p-4 transition-colors hover:bg-muted/30">
                        <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-[10px]">切片 {chunk.index + 1}</Badge>
                          <span>{chunk.tokenCount} tokens</span>
                        </div>
                        <p className="whitespace-pre-wrap break-words text-sm leading-6">{chunk.content}</p>
                      </article>
                    ))
                  ) : (
                    <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">暂无切片内容</div>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function StatCard({ label, value, tone }: { label: string; value: number; tone?: "success" | "warning" | "danger" }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/30">
      {tone && <span className={cn("size-2.5 rounded-full", tone === "success" ? "bg-emerald-600" : tone === "warning" ? "bg-amber-500" : "bg-red-600")} />}
      <div>
        <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

function MetaCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1.5 text-sm font-medium">{value}</div>
    </div>
  )
}

function EmptyState({ icon: Icon, title, description, action }: { icon: typeof FileSearch; title: string; description: string; action: React.ReactNode }) {
  return <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed px-6 text-center"><Icon className="size-9 text-muted-foreground/50" /><h2 className="mt-4 font-medium">{title}</h2><p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p><div className="mt-5">{action}</div></div>
}
