"use client"

import { useState } from "react"
import { BookOpen, CheckSquare, Code2, FileSpreadsheet, FileText, MoreHorizontal, Square, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { DocumentItem } from "@/lib/types"
import { cn } from "@/lib/utils"

interface DocumentsTableProps {
  data: DocumentItem[]
  onPreview: (document: DocumentItem) => void
  onDelete: (document: DocumentItem) => void
}

export default function DocumentsTable({ data, onPreview, onDelete }: DocumentsTableProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === data.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(data.map((d) => d.id)))
    }
  }

  const selectedDocuments = data.filter((d) => selectedIds.has(d.id))

  return (
    <>
      {/* 批量操作栏 */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-2.5">
          <span className="text-sm font-medium">
            已选择 <span className="text-foreground">{selectedIds.size}</span> 项
          </span>
          <div className="mx-2 h-4 w-px bg-border" />
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-destructive hover:text-destructive"
            onClick={() => {
              selectedDocuments.forEach((doc) => onDelete(doc))
              setSelectedIds(new Set())
            }}
          >
            <Trash2 className="mr-1.5 size-3.5" />
            批量删除
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 ml-auto"
            onClick={() => setSelectedIds(new Set())}
          >
            取消选择
          </Button>
        </div>
      )}

      {/* 桌面端表格 */}
      <div className="hidden overflow-hidden rounded-lg border md:block">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-10">
                <button type="button" onClick={toggleSelectAll} className="flex items-center">
                  {selectedIds.size === data.length ? (
                    <CheckSquare className="size-4 text-primary" />
                  ) : (
                    <Square className="size-4 text-muted-foreground" />
                  )}
                </button>
              </TableHead>
              <TableHead className="w-[40%]">文档</TableHead>
              <TableHead>知识库</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">大小</TableHead>
              <TableHead className="text-right">切片</TableHead>
              <TableHead className="w-14"><span className="sr-only">操作</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((document) => (
              <TableRow
                key={document.id}
                className={cn(
                  "h-[68px] transition-colors",
                  selectedIds.has(document.id) && "bg-muted/50",
                )}
              >
                <TableCell>
                  <button type="button" onClick={() => toggleSelect(document.id)}>
                    {selectedIds.has(document.id) ? (
                      <CheckSquare className="size-4 text-primary" />
                    ) : (
                      <Square className="size-4 text-muted-foreground" />
                    )}
                  </button>
                </TableCell>
                <TableCell>
                  <button type="button" className="flex min-w-0 items-center gap-3 text-left group" onClick={() => onPreview(document)}>
                    <DocumentIcon type={document.fileType} />
                    <div className="min-w-0">
                      <p className="max-w-md truncate text-sm font-medium group-hover:text-primary transition-colors">{document.fileName}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{formatDate(document.updatedAt)}</p>
                    </div>
                  </button>
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 max-w-44 truncate text-sm text-muted-foreground">
                    <span className="size-1.5 rounded-full bg-muted-foreground/40" />
                    {document.kbName}
                  </span>
                </TableCell>
                <TableCell><DocumentStatus document={document} /></TableCell>
                <TableCell className="text-right text-sm tabular-nums text-muted-foreground">{formatFileSize(document.fileSize)}</TableCell>
                <TableCell className="text-right text-sm tabular-nums">{document.chunkCount}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`${document.fileName}的更多操作`}><MoreHorizontal /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onPreview(document)}><BookOpen />查看内容</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => onDelete(document)}><Trash2 />移入回收站</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 移动端卡片列表 */}
      <div className="divide-y overflow-hidden rounded-lg border md:hidden">
        {data.map((document) => (
          <article key={document.id} className={cn("p-4 transition-colors", selectedIds.has(document.id) && "bg-muted/50")}>
            <div className="flex items-start gap-3">
              <button type="button" onClick={() => toggleSelect(document.id)} className="mt-1">
                {selectedIds.has(document.id) ? (
                  <CheckSquare className="size-4 text-primary" />
                ) : (
                  <Square className="size-4 text-muted-foreground" />
                )}
              </button>
              <DocumentIcon type={document.fileType} />
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onPreview(document)}>
                <p className="truncate text-sm font-medium">{document.fileName}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground">{document.kbName}</p>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="更多操作"><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end"><DropdownMenuItem onClick={() => onPreview(document)}><BookOpen />查看内容</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onClick={() => onDelete(document)}><Trash2 />移入回收站</DropdownMenuItem></DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="mt-4 flex items-center justify-between pl-7"><DocumentStatus document={document} /><span className="text-xs text-muted-foreground">{formatFileSize(document.fileSize)} · {document.chunkCount} 个切片</span></div>
          </article>
        ))}
      </div>
    </>
  )
}

export function DocumentStatus({ document }: { document: DocumentItem }) {
  if (document.status === "completed") return <Badge variant="outline" className="gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400"><span className="size-1.5 rounded-full bg-emerald-600" />可检索</Badge>
  if (document.status === "failed") return <Badge variant="outline" className="gap-1.5 border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"><span className="size-1.5 rounded-full bg-red-600" />处理失败</Badge>
  return <div className="w-28"><div className="mb-1.5 flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-400"><span>处理中</span><span>{document.progress}%</span></div><Progress value={document.progress} className="h-1.5 bg-amber-100 [&_[data-slot=progress-indicator]]:bg-amber-500" /></div>
}

export function DocumentIcon({ type }: { type: string }) {
  const normalized = type.toLowerCase()
  const Icon = ["ts", "js", "py", "java"].includes(normalized) ? Code2 : normalized === "csv" ? FileSpreadsheet : FileText
  return <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/50", ["ts", "js", "py", "java"].includes(normalized) ? "text-amber-700" : normalized === "csv" ? "text-emerald-700" : "text-blue-700")}><Icon className="size-4" /></div>
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value))
}
