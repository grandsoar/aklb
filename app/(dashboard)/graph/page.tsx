"use client"

import { useEffect, useMemo, useState } from "react"
import { forceCenter, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum, type SimulationNodeDatum } from "d3-force"
import { Network, Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useGraphQuery, useKnowledgeBasesQuery } from "@/lib/queries"
import type { GraphEdge, GraphNode } from "@/lib/types"

type PositionedNode = GraphNode & SimulationNodeDatum
type PositionedEdge = Omit<GraphEdge, "source" | "target"> & SimulationLinkDatum<PositionedNode>

const NODE_COLORS: Record<GraphNode["type"], { fill: string; text: string }> = {
  concept: { fill: "#059669", text: "#ffffff" },
  document: { fill: "#2563eb", text: "#ffffff" },
  entity: { fill: "#7c3aed", text: "#ffffff" },
  topic: { fill: "#d97706", text: "#ffffff" },
}

const TYPE_LABELS: Record<GraphNode["type"], string> = {
  concept: "概念",
  document: "文档",
  entity: "实体",
  topic: "主题",
}

export default function GraphPage() {
  const [kbId, setKbId] = useState("all")
  const [selected, setSelected] = useState<GraphNode | null>(null)
  const [keyword, setKeyword] = useState("")
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
  const { data: kbs = [] } = useKnowledgeBasesQuery()
  const { data, isLoading } = useGraphQuery(kbId)
  const [nodes, setNodes] = useState<PositionedNode[]>([])
  const [edges, setEdges] = useState<PositionedEdge[]>([])

  const visibleNodes = useMemo(
    () => nodes.filter((node) => !keyword || node.label.toLowerCase().includes(keyword.toLowerCase())),
    [nodes, keyword],
  )

  useEffect(() => {
    if (!data) return
    const simNodes: PositionedNode[] = data.nodes.map((node) => ({ ...node }))
    const simEdges: PositionedEdge[] = data.edges.map((edge) => ({ ...edge }))
    const simulation = forceSimulation(simNodes)
      .force("link", forceLink<PositionedNode, PositionedEdge>(simEdges).id((node) => node.id).distance(120))
      .force("charge", forceManyBody().strength(-350))
      .force("center", forceCenter(420, 260))
      .force("x", forceX(420).strength(0.05))
      .force("y", forceY(260).strength(0.05))
      .stop()

    for (let i = 0; i < 200; i += 1) simulation.tick()
    setNodes([...simNodes])
    setEdges([...simEdges])
  }, [data])

  return (
    <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <header className="flex flex-col gap-5 border-b pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            知识关联
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">知识图谱</h1>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            可视化展示知识实体之间的关联关系，点击节点查看详情。
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="h-10 pl-9 sm:w-56" placeholder="搜索节点" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
          </div>
          <Select value={kbId} onValueChange={setKbId}>
            <SelectTrigger className="h-10 sm:w-48"><SelectValue placeholder="知识库" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部知识库</SelectItem>
              {kbs.map((kb) => <SelectItem key={kb.id} value={kb.id}>{kb.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </header>

      <section className="grid min-h-0 flex-1 gap-6 xl:grid-cols-[1fr_340px]">
        {/* 图谱区域 */}
        <div className="overflow-hidden rounded-xl border bg-card">
          {isLoading ? (
            <div className="flex h-[520px] items-center justify-center">
              <Skeleton className="h-48 w-48 rounded-full" />
            </div>
          ) : nodes.length === 0 ? (
            <div className="flex h-[520px] flex-col items-center justify-center text-center">
              <Network className="size-10 text-muted-foreground/40" />
              <p className="mt-3 text-sm font-medium">暂无图谱数据</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">上传文档并完成后，系统会自动抽取知识实体和关联关系。</p>
            </div>
          ) : (
            <svg className="h-[520px] w-full" viewBox="0 0 840 520" role="img" aria-label="知识图谱">
              {/* 边 */}
              {edges.map((edge) => {
                const source = edge.source as PositionedNode
                const target = edge.target as PositionedNode
                const isHighlighted = hoveredNode && (source.id === hoveredNode || target.id === hoveredNode)
                return (
                  <line
                    key={edge.id}
                    x1={source.x} y1={source.y}
                    x2={target.x} y2={target.y}
                    stroke="currentColor"
                    strokeOpacity={isHighlighted ? 0.5 : 0.15}
                    strokeWidth={isHighlighted ? 2 + edge.weight : 1}
                    className="transition-all duration-200"
                  />
                )
              })}
              {/* 边标签 */}
              {edges.map((edge) => {
                const source = edge.source as PositionedNode
                const target = edge.target as PositionedNode
                return (
                  <text
                    key={`${edge.id}_label`}
                    x={((source.x ?? 0) + (target.x ?? 0)) / 2}
                    y={((source.y ?? 0) + (target.y ?? 0)) / 2}
                    className="fill-muted-foreground text-[9px] pointer-events-none"
                    textAnchor="middle"
                    dy="-4"
                  >
                    {edge.label}
                  </text>
                )
              })}
              {/* 节点 */}
              {visibleNodes.map((node) => {
                const colors = NODE_COLORS[node.type]
                const isHovered = hoveredNode === node.id
                const isSelected = selected?.id === node.id
                const radius = node.type === "document" ? 22 : 28
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x ?? 0},${node.y ?? 0})`}
                    onClick={() => setSelected(node)}
                    onMouseEnter={() => setHoveredNode(node.id)}
                    onMouseLeave={() => setHoveredNode(null)}
                    className="cursor-pointer"
                  >
                    {(isHovered || isSelected) && (
                      <circle r={radius + 4} fill="none" stroke={colors.fill} strokeOpacity={0.3} strokeWidth={2} />
                    )}
                    <circle
                      r={radius}
                      fill={colors.fill}
                      opacity={isHovered ? 1 : 0.9}
                      className="transition-all duration-200"
                    />
                    <text
                      textAnchor="middle"
                      y="4"
                      className="pointer-events-none text-[10px] font-medium"
                      fill={colors.text}
                    >
                      {node.label.length > 6 ? `${node.label.slice(0, 6)}...` : node.label}
                    </text>
                    {isHovered && (
                      <g transform={`translate(0, ${-radius - 12})`}>
                        <rect x={-node.label.length * 4 - 8} y={-10} width={node.label.length * 8 + 16} height={20} rx={4} fill="hsl(var(--popover))" stroke="hsl(var(--border))" strokeWidth={1} />
                        <text textAnchor="middle" y="4" className="fill-foreground text-[10px]">{node.label}</text>
                      </g>
                    )}
                  </g>
                )
              })}
            </svg>
          )}
        </div>

        {/* 右侧详情面板 */}
        <aside className="h-fit space-y-4 xl:sticky xl:top-6">
          <div className="rounded-xl border p-4">
            <h3 className="mb-3 text-xs font-medium text-muted-foreground">节点类型</h3>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(NODE_COLORS).map(([type, colors]) => (
                <div key={type} className="flex items-center gap-2">
                  <span className="size-3 rounded-full" style={{ backgroundColor: colors.fill }} />
                  <span className="text-xs">{TYPE_LABELS[type as GraphNode["type"]]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border">
            <div className="border-b px-4 py-3">
              <h3 className="text-sm font-medium">节点详情</h3>
            </div>
            {selected ? (
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg" style={{ backgroundColor: `${NODE_COLORS[selected.type].fill}20` }}>
                    <span className="size-4 rounded-full" style={{ backgroundColor: NODE_COLORS[selected.type].fill }} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{selected.label}</p>
                    <Badge variant="outline" className="mt-1 text-[10px] font-normal">{TYPE_LABELS[selected.type]}</Badge>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border bg-muted/20 p-3">
                    <p className="text-[10px] text-muted-foreground">关联文档</p>
                    <p className="mt-1 text-lg font-semibold">{selected.documentCount}</p>
                  </div>
                  <div className="rounded-lg border bg-muted/20 p-3">
                    <p className="text-[10px] text-muted-foreground">节点类型</p>
                    <p className="mt-1 text-sm font-medium">{TYPE_LABELS[selected.type]}</p>
                  </div>
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  关联搜索会先通过知识图谱找到相关文档，再调用向量检索获取上下文切片。
                </p>
              </div>
            ) : (
              <div className="flex min-h-40 items-center justify-center p-6 text-center">
                <p className="text-sm text-muted-foreground">点击图谱中的节点查看详情</p>
              </div>
            )}
          </div>
        </aside>
      </section>
    </main>
  )
}
