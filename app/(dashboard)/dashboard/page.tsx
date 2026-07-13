"use client"

import Link from "next/link"
import { ArrowRight, Database, FileText, MessageSquare, Plus, Trash2, Upload } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useDashboardQuery } from "@/lib/queries"

const statsMeta = [
  { key: "knowledgeBases", label: "知识库数量", icon: Database, color: "text-blue-600" },
  { key: "documents", label: "文档总数", icon: FileText, color: "text-emerald-600" },
  { key: "conversations", label: "对话次数", icon: MessageSquare, color: "text-violet-600" },
  { key: "trashItems", label: "回收站文件数", icon: Trash2, color: "text-amber-600" },
] as const

export default function DashboardPage() {
  const { data, isLoading } = useDashboardQuery()

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">工作台</h1>
          <p className="text-sm text-muted-foreground">全局概览、最近动态和高频入口</p>
        </div>
        <Button asChild className="gap-2 sm:w-auto">
          <Link href="/chat">
            <MessageSquare className="size-4" />
            发起聊天
          </Link>
        </Button>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {statsMeta.map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.key} className="rounded-lg">
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription>{item.label}</CardDescription>
                <Icon className={`size-5 ${item.color}`} />
              </CardHeader>
              <CardContent>
                {isLoading ? <Skeleton className="h-8 w-20" /> : <div className="text-3xl font-semibold">{data?.stats[item.key] ?? 0}</div>}
              </CardContent>
            </Card>
          )
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="rounded-lg">
          <CardHeader>
            <CardTitle>最近操作动态</CardTitle>
            <CardDescription>最新上传文档和最近聊天摘要</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-16 rounded-md" />)
            ) : (
              data?.activities.map((activity) => (
                <div key={activity.id} className="flex items-start justify-between gap-3 rounded-md border p-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{activity.title}</p>
                      <Badge variant="secondary" className="rounded-md">{activity.type}</Badge>
                    </div>
                    <p className="mt-1 truncate text-sm text-muted-foreground">{activity.description}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{new Date(activity.createdAt).toLocaleDateString("zh-CN")}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="rounded-lg">
            <CardHeader>
              <CardTitle>快速入口</CardTitle>
              <CardDescription>围绕个人知识沉淀的核心路径</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <Button asChild variant="outline" className="justify-between rounded-md">
                <Link href="/knowledge-base">
                  <span className="inline-flex items-center gap-2"><Plus className="size-4" />创建知识库</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-between rounded-md">
                <Link href="/documents">
                  <span className="inline-flex items-center gap-2"><Upload className="size-4" />上传文档</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-between rounded-md">
                <Link href="/chat">
                  <span className="inline-flex items-center gap-2"><MessageSquare className="size-4" />知识库问答</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="rounded-lg">
            <CardHeader>
              <CardTitle>最近聊天</CardTitle>
              <CardDescription>按更新时间排序</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data?.recentChats.map((chat) => (
                <Link key={chat.id} href="/chat" className="block rounded-md border p-3 transition-colors hover:bg-muted/50">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate font-medium">{chat.title}</p>
                    <Badge variant="outline" className="rounded-md">{chat.mode === "rag" ? "RAG" : "自由"}</Badge>
                  </div>
                  <p className="mt-1 truncate text-sm text-muted-foreground">{chat.preview}</p>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  )
}
