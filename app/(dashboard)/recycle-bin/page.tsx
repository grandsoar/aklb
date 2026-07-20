"use client"

import { Database, FileText, MessageSquare, RotateCcw, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useRestoreTrashMutation, useTrashQuery } from "@/lib/queries"
import type { TrashItem } from "@/lib/types"
import { cn } from "@/lib/utils"

const TYPE_CONFIG: Record<TrashItem["type"], { icon: typeof Database; label: string; color: string }> = {
  "knowledge-base": { icon: Database, label: "知识库", color: "text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/30" },
  document: { icon: FileText, label: "文档", color: "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/30" },
  conversation: { icon: MessageSquare, label: "对话", color: "text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/30" },
}

export default function RecycleBinPage() {
  const { data: items = [], isLoading } = useTrashQuery()
  const mutation = useRestoreTrashMutation()

  const kbCount = items.filter((i) => i.type === "knowledge-base").length
  const docCount = items.filter((i) => i.type === "document").length
  const chatCount = items.filter((i) => i.type === "conversation").length

  return (
    <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <header className="flex flex-col gap-5 border-b pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-amber-500" />
            回收站
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">回收站</h1>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            已删除的内容将保留 30 天，届时自动永久清除。
          </p>
        </div>
      </header>

      {/* 统计 */}
      <section className="grid grid-cols-3 gap-3">
        <MiniStat icon={Database} label="知识库" value={kbCount} color="text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/30" />
        <MiniStat icon={FileText} label="文档" value={docCount} color="text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/30" />
        <MiniStat icon={MessageSquare} label="对话" value={chatCount} color="text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/30" />
      </section>

      {/* 列表 */}
      <section className="rounded-xl border">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <Trash2 className="size-6 text-muted-foreground/50" />
            </div>
            <h2 className="mt-4 text-sm font-medium">回收站为空</h2>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">删除的知识库、文档和对话会出现在这里，30 天内可恢复。</p>
          </div>
        ) : (
          <div className="divide-y">
            {items.map((item) => (
              <TrashItemRow key={`${item.type}-${item.id}`} item={item} mutation={mutation} />
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

function TrashItemRow({ item, mutation }: { item: TrashItem; mutation: ReturnType<typeof useRestoreTrashMutation> }) {
  const config = TYPE_CONFIG[item.type]
  const Icon = config.icon
  const isUrgent = item.daysLeft <= 3

  return (
    <div className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30">
      <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", config.color)}>
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">{item.name}</p>
          <Badge variant="outline" className="shrink-0 text-[10px] font-normal">{config.label}</Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{item.meta}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className={cn("text-xs tabular-nums", isUrgent ? "text-destructive font-medium" : "text-muted-foreground")}>
          剩余 {item.daysLeft} 天
        </span>
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => mutation.mutate({ id: item.id, type: item.type, action: "restore" }, { onSuccess: () => toast.success("已恢复") })}
                disabled={mutation.isPending}
              >
                <RotateCcw className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>恢复</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive hover:text-destructive"
                onClick={() => mutation.mutate({ id: item.id, type: item.type, action: "purge" }, { onSuccess: () => toast.success("已永久删除") })}
                disabled={mutation.isPending}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>永久删除</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  )
}

function MiniStat({ icon: Icon, label, value, color }: { icon: typeof Database; label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/30">
      <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", color)}>
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}
