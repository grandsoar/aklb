"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  DatabaseIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  NetworkIcon,
  Trash2Icon,
} from "lucide-react"

import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"

const navGroups = [
  {
    label: "主功能",
    items: [
      { title: "工作台", url: "/dashboard", icon: LayoutDashboardIcon },
      { title: "知识库", url: "/knowledge-base", icon: DatabaseIcon },
      { title: "文档", url: "/documents", icon: FileTextIcon },
    ],
  },
  {
    label: "AI 功能",
    items: [
      { title: "智能问答", url: "/chat", icon: MessageSquareIcon },
      { title: "知识图谱", url: "/graph", icon: NetworkIcon },
    ],
  },
  {
    label: "系统",
    items: [
      { title: "回收站", url: "/recycle-bin", icon: Trash2Icon },
    ],
  },
]

export function NavMain() {
  const pathname = usePathname()
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <SidebarContent className="py-3">
      {navGroups.map((group) => (
        <div key={group.label}>
          <SidebarGroup>
            <SidebarGroupLabel className="px-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive(item.url)}
                        tooltip={item.title}
                        className="h-10 rounded-md data-[active=true]:bg-sidebar-primary data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary-foreground"
                      >
                        <Link href={item.url}>
                          <Icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </div>
      ))}
    </SidebarContent>
  )
}
