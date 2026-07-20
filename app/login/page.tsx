"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { BrainCircuit, Database, Loader2, LogIn, MessageSquare, Network } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiClient } from "@/lib/api-client"
import { useAppStore } from "@/lib/app-store"
import { queryKeys } from "@/lib/queries"
import type { User } from "@/lib/types"

const features = [
  { icon: Database, label: "知识库管理", desc: "按主题组织资料，构建个人知识体系" },
  { icon: MessageSquare, label: "AI 智能问答", desc: "基于 RAG 检索，精准回答知识问题" },
  { icon: Network, label: "知识图谱", desc: "可视化展示知识实体间的关联关系" },
]

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>}>
      <LoginForm />
    </Suspense>
  )
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get("next") || "/dashboard"
  const queryClient = useQueryClient()
  const setUser = useAppStore((state) => state.setUser)

  const mutation = useMutation({
    mutationFn: (body: { email: string; password: string }) => apiClient<User>("/api/auth/login", { method: "POST", body }),
    onSuccess: (user) => {
      setUser(user)
      queryClient.setQueryData(queryKeys.me, user)
      toast.success("登录成功")
      router.replace(next)
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "登录失败"),
  })

  return (
    <main className="flex min-h-screen">
      {/* 左侧品牌展示 */}
      <div className="hidden flex-1 flex-col justify-between bg-gradient-to-br from-slate-50 to-slate-100 p-10 dark:from-slate-950 dark:to-slate-900 lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary">
              <BrainCircuit className="size-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-semibold">AI 知识库</span>
          </div>
          <div className="mt-16 space-y-8">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">你的个人 AI 知识助手</h2>
              <p className="mt-3 max-w-md text-muted-foreground leading-7">
                上传文档、构建知识库、智能问答，让 AI 帮你沉淀和检索个人知识。
              </p>
            </div>
            <div className="space-y-4">
              {features.map((feature) => (
                <div key={feature.label} className="flex items-start gap-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-background">
                    <feature.icon className="size-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{feature.label}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">全栈 AI RAG 工作台 · Next.js + Vercel AI SDK + pgvector</p>
      </div>

      {/* 右侧表单 */}
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm space-y-6">
          <div className="lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary">
                <BrainCircuit className="size-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-semibold">AI 知识库</span>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">登录</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">输入邮箱和密码登录你的账号</p>
          </div>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              mutation.mutate({
                email: String(form.get("email") || ""),
                password: String(form.get("password") || ""),
              })
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="email">邮箱</Label>
              <Input id="email" name="email" type="email" placeholder="you@example.com" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input id="password" name="password" type="password" placeholder="输入密码" required />
            </div>
            <Button className="w-full gap-2" type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
              登录
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            还没有账号？ <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/register">去注册</Link>
          </p>
        </div>
      </div>
    </main>
  )
}
