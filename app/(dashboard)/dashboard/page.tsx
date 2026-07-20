"use client"

import Link from "next/link"
import { ArrowRight, Database, FileText, MessageSquare, Plus, Trash2, Upload } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAppStore } from "@/lib/app-store"
import { useDashboardQuery } from "@/lib/queries"
import type { Activity, ChatConversation, DashboardOverview } from "@/lib/types"

const statsMeta = [
  { key: "knowledgeBases", label: "知识库", icon: Database, accent: "text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/30" },
  { key: "documents", label: "文档总数", icon: FileText, accent: "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/30" },
  { key: "conversations", label: "对话次数", icon: MessageSquare, accent: "text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/30" },
  { key: "trashItems", label: "回收站", icon: Trash2, accent: "text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/30" },
] as const

export default function DashboardPage() {
  const { data, isLoading } = useDashboardQuery()
  const user = useAppStore((s) => s.user)

  return (
    <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      {/* 欢迎区域 */}
      <header className="flex flex-col gap-5 border-b pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            工作台
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {user?.nickname ? `${user.nickname}，欢迎回来` : "工作台"}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            全局概览、最近动态和高频入口，快速掌控你的知识资产。
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="lg" className="shadow-sm">
            <Link href="/chat">
              <MessageSquare data-icon="inline-start" />
              发起问答
            </Link>
          </Button>
        </div>
      </header>

      {/* 统计卡片 */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statsMeta.map((item) => {
          const Icon = item.icon
          const value = isLoading ? null : (data?.stats[item.key] ?? 0)
          return (
            <div key={item.key} className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/30">
              <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${item.accent}`}>
                <Icon className="size-5" />
              </div>
              <div>
                {isLoading ? <Skeleton className="h-7 w-12" /> : <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>}
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            </div>
          )
        })}
      </section>

      {/* 主体内容 */}
      <section className="grid gap-6 xl:grid-cols-[1fr_380px]">
        {/* 左侧：最近动态 */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">最近动态</h2>
            <span className="text-xs text-muted-foreground">最新上传和问答</span>
          </div>
          <div className="rounded-xl border">
            {isLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
              </div>
            ) : data?.activities.length ? (
              <div className="divide-y">
                {data.activities.map((activity) => (
                  <ActivityItem key={activity.id} activity={activity} />
                ))}
              </div>
            ) : (
              <EmptyBlock title="暂无动态" description="上传文档或开始问答后，这里会展示你的操作记录。" />
            )}
          </div>
        </div>

        {/* 右侧：快速入口 + 最近聊天 */}
        <div className="space-y-6">
          {/* 文档解析状态 */}
          <div className="space-y-3">
            <h2 className="text-sm font-medium">文档解析</h2>
            {isLoading ? (
              <Skeleton className="h-28 rounded-xl" />
            ) : (
              <DocumentStatusCard status={data?.documentStatus} />
            )}
          </div>

          {/* 快速入口 */}
          <div className="space-y-3">
            <h2 className="text-sm font-medium">快速入口</h2>
            <div className="grid grid-cols-2 gap-2">
              <QuickLink href="/knowledge-base" icon={Database} label="知识库" description="管理主题空间" color="text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/30" />
              <QuickLink href="/documents" icon={Upload} label="上传文档" description="导入资料文件" color="text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/30" />
              <QuickLink href="/chat" icon={MessageSquare} label="知识问答" description="AI 智能检索" color="text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/30" />
              <QuickLink href="/recycle-bin" icon={Trash2} label="回收站" description="恢复已删内容" color="text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/30" />
            </div>
          </div>

          {/* 最近聊天 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">最近聊天</h2>
              <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                <Link href="/chat">
                  查看全部 <ArrowRight className="ml-1 size-3" />
                </Link>
              </Button>
            </div>
            <div className="rounded-xl border">
              {isLoading ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
                </div>
              ) : data?.recentChats.length ? (
                <div className="divide-y">
                  {data.recentChats.map((chat) => (
                    <ChatItem key={chat.id} chat={chat} />
                  ))}
                </div>
              ) : (
                <EmptyBlock title="暂无聊天" description="发起一次知识问答，对话记录会出现在这里。" compact />
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

function ActivityItem({ activity }: { activity: Activity }) {
  const iconMap: Record<Activity["type"], typeof Database> = {
    document: FileText,
    chat: MessageSquare,
    "knowledge-base": Database,
    system: Plus,
  }
  const Icon = iconMap[activity.type] || FileText
  const colorMap: Record<Activity["type"], string> = {
    document: "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/30",
    chat: "text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/30",
    "knowledge-base": "text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/30",
    system: "text-muted-foreground bg-muted",
  }

  return (
    <div className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30">
      <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${colorMap[activity.type]}`}>
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">{activity.title}</p>
          <Badge variant="secondary" className="shrink-0 text-[10px] font-normal">{activity.type === "knowledge-base" ? "知识库" : activity.type === "document" ? "文档" : activity.type === "chat" ? "问答" : "系统"}</Badge>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{activity.description}</p>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">{formatRelativeTime(activity.createdAt)}</span>
    </div>
  )
}

function ChatItem({ chat }: { chat: ChatConversation }) {
  return (
    <Link href="/chat" className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400">
        <MessageSquare className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{chat.title}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{chat.preview}</p>
      </div>
      <Badge variant="outline" className="shrink-0 text-[10px] font-normal">{chat.mode === "rag" ? "RAG" : "自由"}</Badge>
    </Link>
  )
}

function DocumentStatusCard({ status }: { status?: DashboardOverview["documentStatus"] }) {
  const { processing = 0, completed = 0, failed = 0 } = status ?? {}
  const total = processing + completed + failed
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100))

  const rows = [
    { label: "已完成", value: completed, bar: "bg-emerald-500", dot: "bg-emerald-500" },
    { label: "解析中", value: processing, bar: "bg-blue-500", dot: "bg-blue-500" },
    { label: "解析失败", value: failed, bar: "bg-rose-500", dot: "bg-rose-500" },
  ]

  if (total === 0) {
    return <EmptyBlock title="暂无文档" description="上传文档后，这里会展示解析进度分布。" compact />
  }

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      {/* 叠加进度条 */}
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
        {rows.map((row) =>
          row.value > 0 ? (
            <div key={row.label} className={row.bar} style={{ width: `${pct(row.value)}%` }} />
          ) : null,
        )}
      </div>
      {/* 明细 */}
      <div className="space-y-1.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className={`size-2 rounded-full ${row.dot}`} />
              {row.label}
            </span>
            <span className="tabular-nums font-medium">
              {row.value}
              <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                {pct(row.value)}%
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function QuickLink({ href, icon: Icon, label, description, color }: {
  href: string; icon: typeof Database; label: string; description: string; color: string
}) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl border p-3 transition-all hover:border-foreground/15 hover:shadow-sm">
      <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${color}`}>
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="truncate text-[11px] text-muted-foreground">{description}</p>
      </div>
    </Link>
  )
}

function EmptyBlock({ title, description, compact = false }: { title: string; description: string; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-8 text-center ${compact ? "" : "min-h-40"}`}>
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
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
