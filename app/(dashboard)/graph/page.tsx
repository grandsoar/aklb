"use client"

import { useEffect, useMemo, useState } from "react"
import { forceCenter, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum, type SimulationNodeDatum } from "d3-force"
import { Network, Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useGraphQuery, useKnowledgeBasesQuery } from "@/lib/queries"
import type { GraphEdge, GraphNode } from "@/lib/types"

type PositionedNode = GraphNode & SimulationNodeDatum

type PositionedEdge = Omit<GraphEdge, "source" | "target"> & SimulationLinkDatum<PositionedNode>

export default function GraphPage() {
  const [kbId, setKbId] = useState("all")
  const [selected, setSelected] = useState<GraphNode | null>(null)
  const [keyword, setKeyword] = useState("")
  const { data: kbs = [] } = useKnowledgeBasesQuery()
  const { data } = useGraphQuery(kbId)
  const [nodes, setNodes] = useState<PositionedNode[]>([])
  const [edges, setEdges] = useState<PositionedEdge[]>([])

  const visibleNodes = useMemo(
    () => nodes.filter((node) => !keyword || node.label.toLowerCase().includes(keyword.toLowerCase())),
    [nodes, keyword]
  )

  useEffect(() => {
    if (!data) return
    const simNodes: PositionedNode[] = data.nodes.map((node) => ({ ...node }))
    const simEdges: PositionedEdge[] = data.edges.map((edge) => ({ ...edge }))
    const simulation = forceSimulation(simNodes)
      .force("link", forceLink<PositionedNode, PositionedEdge>(simEdges).id((node) => node.id).distance(115))
      .force("charge", forceManyBody().strength(-340))
      .force("center", forceCenter(420, 250))
      .force("x", forceX(420).strength(0.05))
      .force("y", forceY(250).strength(0.05))
      .stop()

    for (let i = 0; i < 180; i += 1) simulation.tick()
    setNodes([...simNodes])
    setEdges([...simEdges])
  }, [data])

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">知识图谱</h1>
          <p className="text-sm text-muted-foreground">实体关系抽取、三元组去重与可视化关联搜索</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9 sm:w-64" placeholder="搜索节点" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
          </div>
          <Select value={kbId} onValueChange={setKbId}>
            <SelectTrigger className="sm:w-56"><SelectValue placeholder="知识库" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部知识库</SelectItem>
              {kbs.map((kb) => <SelectItem key={kb.id} value={kb.id}>{kb.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <section className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card className="rounded-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Network className="size-5 text-emerald-600" />关系网络</CardTitle>
            <CardDescription>GET /api/graph?kbId=xxx 返回节点、关系、类型，前端使用 d3-force 布局</CardDescription>
          </CardHeader>
          <CardContent>
            <svg className="h-[520px] w-full rounded-md border bg-muted/20" viewBox="0 0 840 500" role="img" aria-label="知识图谱">
              {edges.map((edge) => {
                const source = edge.source as PositionedNode
                const target = edge.target as PositionedNode
                return <line key={edge.id} x1={source.x} y1={source.y} x2={target.x} y2={target.y} stroke="currentColor" strokeOpacity="0.22" strokeWidth={1 + edge.weight} />
              })}
              {edges.map((edge) => {
                const source = edge.source as PositionedNode
                const target = edge.target as PositionedNode
                return <text key={`${edge.id}_label`} x={((source.x ?? 0) + (target.x ?? 0)) / 2} y={((source.y ?? 0) + (target.y ?? 0)) / 2} className="fill-muted-foreground text-[10px]">{edge.label}</text>
              })}
              {visibleNodes.map((node) => (
                <g key={node.id} transform={`translate(${node.x ?? 0},${node.y ?? 0})`} onClick={() => setSelected(node)} className="cursor-pointer">
                  <circle r={node.type === "document" ? 20 : 26} className={node.type === "document" ? "fill-blue-600" : "fill-emerald-600"} opacity="0.9" />
                  <text textAnchor="middle" y="4" className="pointer-events-none fill-white text-[10px] font-medium">{node.label.slice(0, 8)}</text>
                </g>
              ))}
            </svg>
          </CardContent>
        </Card>

        <Card className="h-fit rounded-lg">
          <CardHeader>
            <CardTitle>节点详情</CardTitle>
            <CardDescription>点击节点后可连接回文档切片与向量搜索</CardDescription>
          </CardHeader>
          <CardContent>
            {selected ? (
              <div className="space-y-3">
                <div className="rounded-md border p-3">
                  <p className="font-medium">{selected.label}</p>
                  <Badge className="mt-2 rounded-md">{selected.type}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">关联文档数：{selected.documentCount}</p>
                <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">关联搜索会先通过 Neo4j 找到文档，再调用 pgvector 获取上下文切片。</p>
              </div>
            ) : (
              <div className="flex min-h-40 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">选择一个节点</div>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
