"use client"

import { RotateCcw, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useRestoreTrashMutation, useTrashQuery } from "@/lib/queries"

export default function RecycleBinPage() {
  const { data: items = [], isLoading } = useTrashQuery()
  const mutation = useRestoreTrashMutation()

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">回收站</h1>
        <p className="text-sm text-muted-foreground">知识库、文档和会话的软删除与 30 天清理机制</p>
      </div>

      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle>已删除条目</CardTitle>
          <CardDescription>永久删除会级联清理对象存储、PostgreSQL 切片向量、Neo4j 节点关系和数据库记录</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名称</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>来源</TableHead>
                  <TableHead>剩余天数</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="h-28 text-center text-muted-foreground">加载中...</TableCell></TableRow>
                ) : items.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="h-28 text-center text-muted-foreground">回收站为空</TableCell></TableRow>
                ) : items.map((item) => (
                  <TableRow key={`${item.type}-${item.id}`}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell><Badge variant="secondary" className="rounded-md">{item.type}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{item.meta}</TableCell>
                    <TableCell>{item.daysLeft} 天</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="gap-2 rounded-md" onClick={() => mutation.mutate({ id: item.id, type: item.type, action: "restore" }, { onSuccess: () => toast.success("已恢复") })}>
                        <RotateCcw className="size-4" />恢复
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-2 rounded-md text-destructive hover:text-destructive" onClick={() => mutation.mutate({ id: item.id, type: item.type, action: "purge" }, { onSuccess: () => toast.success("已永久删除") })}>
                        <Trash2 className="size-4" />永久删除
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
