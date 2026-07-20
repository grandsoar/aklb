"use client"

import { useRouter } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Bell, LogOut, Moon, PanelLeft, Sun, UserRound } from "lucide-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { apiClient } from "@/lib/api-client"
import { useAppStore } from "@/lib/app-store"
import { queryKeys, useMeQuery } from "@/lib/queries"

export default function SiteHeader() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { resolvedTheme, setTheme } = useTheme()
  const setUser = useAppStore((state) => state.setUser)
  const { data: user } = useMeQuery()

  const logout = useMutation({
    mutationFn: () => apiClient<void>("/api/auth/logout", { method: "POST" }),
    onSuccess: () => {
      setUser(null)
      queryClient.removeQueries({ queryKey: queryKeys.me })
      toast.success("已退出登录")
      router.replace("/login")
    },
  })

  const isDark = resolvedTheme === "dark"

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-3 lg:px-4">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="rounded-md" aria-label="切换侧边栏">
          <PanelLeft className="size-4" />
        </SidebarTrigger>
        <div className="hidden text-sm text-muted-foreground md:block">AI 个人知识库工作台</div>
      </div>

      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="relative rounded-md" aria-label="通知">
              <Bell className="size-4" />
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-destructive" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>暂无新通知</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-md" onClick={() => setTheme(isDark ? "light" : "dark")} aria-label="切换主题">
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>切换主题</TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-9 gap-2 rounded-md px-2">
              <Avatar className="size-7">
                {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.nickname} />}
                <AvatarFallback>{user?.nickname?.slice(0, 1) || <UserRound className="size-4" />}</AvatarFallback>
              </Avatar>
              <span className="hidden max-w-28 truncate text-sm md:inline">{user?.nickname || "用户"}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="truncate">{user?.nickname || "知识库用户"}</div>
              <div className="truncate text-xs font-normal text-muted-foreground">{user?.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => logout.mutate()} className="gap-2">
              <LogOut className="size-4" />
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
