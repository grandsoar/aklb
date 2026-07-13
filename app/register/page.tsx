"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { BrainCircuit, Loader2, UserPlus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiClient } from "@/lib/api-client"
import { useAppStore } from "@/lib/app-store"
import { queryKeys } from "@/lib/queries"
import type { User } from "@/lib/types"

export default function RegisterPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const setUser = useAppStore((state) => state.setUser)

  const mutation = useMutation({
    mutationFn: (body: { email: string; password: string; nickname: string }) =>
      apiClient<User>("/api/auth/register", { method: "POST", body }),
    onSuccess: (user) => {
      setUser(user)
      queryClient.setQueryData(queryKeys.me, user)
      toast.success("注册成功")
      router.replace("/dashboard")
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "注册失败"),
  })

  return (
    <main className="min-h-screen bg-muted/30 px-4 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center">
        <Card className="w-full rounded-lg">
          <CardHeader className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <BrainCircuit className="size-5" />
              </div>
              <div>
                <CardTitle className="text-xl">创建账号</CardTitle>
                <CardDescription>用户信息包含头像、昵称和创建时间</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault()
                const form = new FormData(event.currentTarget)
                mutation.mutate({
                  nickname: String(form.get("nickname") || ""),
                  email: String(form.get("email") || ""),
                  password: String(form.get("password") || ""),
                })
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="nickname">昵称</Label>
                <Input id="nickname" name="nickname" placeholder="例如：前端工程师" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input id="email" name="email" type="email" placeholder="you@example.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <Input id="password" name="password" type="password" minLength={8} required />
              </div>
              <Button className="w-full gap-2" type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
                注册并进入工作台
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              已有账号？ <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/login">去登录</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
