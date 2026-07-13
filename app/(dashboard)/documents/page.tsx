"use client"

import { useState } from "react"
import { BookOpen, Code2, FileText, Loader2, Search, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useCreateDocumentMutation, useDeleteDocumentMutation, useDocumentsQuery, useKnowledgeBasesQuery } from "@/lib/queries"
import type { DocumentItem } from "@/lib/types"

const supported = "PDF、TXT、CSV、MD、js、ts、py、java"

export default function DocumentsPage() {
  const [kbId, setKbId] = useState("all")
  const [search, setSearch] = useState("")
  const [preview, setPreview] = useState<DocumentItem | null>(null)
  const { data: kbs = [] } = useKnowledgeBasesQuery()
  const { data: documents = [], isLoading } = useDocumentsQuery(kbId, search)
  const uploadMutation = useCreateDocumentMutation()
  const deleteMutation = useDeleteDocumentMutation()

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">文档</h1>
          <p className="text-sm text-muted-foreground">上传、解析、切片、预览与按知识库过滤</p>
        </div>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault()
            const file = (new FormData(event.currentTarget).get("file") as File | null)
            const targetKb = kbId === "all" ? kbs[0]?.id : kbId
            if (!file || !targetKb) return toast.error("请选择文件和知识库")
            const ext = file.name.split(".").pop()?.toLowerCase() || "txt"
            uploadMutation.mutate({ kbId: targetKb, fileName: file.name, fileType: ext, fileSize: file.size }, { onSuccess: () => toast.success("已创建处理任务") })
            event.currentTarget.reset()
          }}
        >
          <Input name="file" type="file" className="sm:w-72" />
          <Button type="submit" className="gap-2" disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            上传文档
          </Button>
        </form>
      </div>

      <Card className="rounded-lg">
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>文档列表</CardTitle>
              <CardDescription>支持 {supported}；上传后进入异步处理队列</CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9 sm:w-64" placeholder="搜索文件名" value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <Select value={kbId} onValueChange={setKbId}>
                <SelectTrigger className="sm:w-52"><SelectValue placeholder="知识库" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部知识库</SelectItem>
                  {kbs.map((kb) => <SelectItem key={kb.id} value={kb.id}>{kb.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>文档名称</TableHead>
                  <TableHead>知识库</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>进度</TableHead>
                  <TableHead>切片</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={6} className="h-28 text-center text-muted-foreground">加载中...</TableCell></TableRow>
                ) : documents.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-md bg-muted">
                          {doc.fileType === "ts" || doc.fileType === "js" ? <Code2 className="size-4 text-amber-600" /> : <FileText className="size-4 text-blue-600" />}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{doc.fileName}</p>
                          <p className="text-xs text-muted-foreground">{doc.storageKey}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{doc.kbName}</TableCell>
                    <TableCell><Badge className="rounded-md" variant={doc.status === "completed" ? "default" : "secondary"}>{doc.status}</Badge></TableCell>
                    <TableCell className="min-w-36"><Progress value={doc.progress} /></TableCell>
                    <TableCell>{doc.chunkCount}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="rounded-md" onClick={() => setPreview(doc)} aria-label="预览">
                        <BookOpen className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="rounded-md text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate({ id: doc.id, action: "delete" }, { onSuccess: () => toast.success("已移入回收站") })} aria-label="删除">
                        <Trash2 className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle>切片策略</CardTitle>
          <CardDescription>Markdown 按标题层级，代码按函数/类边界，其他固定 500 tokens 且重叠 50 tokens</CardDescription>
        </CardHeader>
      </Card>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-3xl rounded-lg">
          <DialogHeader><DialogTitle>{preview?.fileName}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Info label="文件类型" value={preview?.fileType || "-"} />
              <Info label="切片数量" value={String(preview?.chunkCount ?? 0)} />
              <Info label="关联图谱" value="已生成节点" />
            </div>
            <pre className="max-h-[420px] overflow-auto rounded-md bg-muted p-4 text-sm leading-7"><code>{preview?.parsedText}</code></pre>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  )
}
