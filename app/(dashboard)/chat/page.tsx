"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Bot,
  ChevronDown,
  Database,
  FileText,
  Loader2,
  Menu,
  MessageSquare,
  Plus,
  SendHorizontal,
  Trash2,
  User,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAppStore } from "@/lib/app-store";
import {
  queryKeys,
  useConversationsQuery,
  useCreateConversationMutation,
  useDeleteConversationMutation,
  useKnowledgeBasesQuery,
  useMessagesQuery,
} from "@/lib/queries";
import type { ChatConversation, Citation } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  // 引用来源存储：messageId -> citations
  const [citationsMap, setCitationsMap] = useState<Record<string, Citation[]>>(
    {},
  );
  // 移动端侧边栏开关
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  // 当前会话 id 的引用（供流式结束回调读取最新值）
  const activeIdRef = useRef<string | null>(null);

  const queryClient = useQueryClient();

  const { activeKbId, setActiveKbId } = useAppStore();
  const { data: kbs = [] } = useKnowledgeBasesQuery();
  const { data: conversations = [], refetch: refetchConversations } =
    useConversationsQuery();
  const createConversation = useCreateConversationMutation();
  const deleteConversation = useDeleteConversationMutation();
  const { data: historyMessages, isLoading: isLoadingHistory } =
    useMessagesQuery(activeConversationId);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;
  const activeKb = kbs.find((kb) => kb.id === activeConversation?.kbId);
  const ragConversations = conversations.filter((c) => c.mode === "rag");
  const freeConversations = conversations.filter((c) => c.mode === "free");

  const { messages, sendMessage, status, setMessages, error, stop } =
    useChat<UIMessage>({
      transport: new DefaultChatTransport({
        api: "/api/chat",
      }),
      onFinish: () => {
        // 流式结束后刷新：消息（获取真实 id + 引用来源）与会话列表（标题/消息数）
        const id = activeIdRef.current;
        if (id) {
          queryClient.invalidateQueries({ queryKey: ["messages", id] });
        }
        queryClient.invalidateQueries({ queryKey: queryKeys.conversations });
      },
    });

  const isStreaming = status === "submitted" || status === "streaming";

  useEffect(() => {
    activeIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    // 流式输出期间不用历史记录覆盖，避免清掉正在生成的消息
    if (historyMessages && activeConversationId && !isStreaming) {
      setMessages(
        historyMessages.map((m) => ({
          id: m.id,
          role: m.role,
          parts: [{ type: "text" as const, text: m.content }],
        })),
      );
      // 加载引用来源
      const map: Record<string, Citation[]> = {};
      for (const m of historyMessages) {
        if (m.citations && m.citations.length > 0) {
          map[m.id] = m.citations;
        }
      }
      setCitationsMap(map);
    }
  }, [historyMessages, activeConversationId, isStreaming, setMessages]);

  useEffect(() => {
    if (!activeConversationId && !isLoadingHistory) {
      setMessages([]);
    }
  }, [activeConversationId, isLoadingHistory, setMessages]);

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const prompt = String(form.get("prompt") || "").trim();
    if (!prompt || isStreaming || createConversation.isPending) return;

    let convId = activeConversationId;
    let convMode: "free" | "rag" = activeConversation?.mode ?? "free";
    let convKbId: string | null = activeConversation?.kbId ?? null;

    // 首次直接输入：无会话时自动创建（默认自由模式）
    if (!convId) {
      try {
        const conversation = await createConversation.mutateAsync({
          title: prompt.slice(0, 30),
          mode: "free",
          kbId: null,
        });
        convId = conversation.id;
        convMode = conversation.mode;
        convKbId = conversation.kbId;
        activeIdRef.current = conversation.id;
        setActiveConversationId(conversation.id);
        refetchConversations();
      } catch {
        return;
      }
    }

    formRef.current?.reset();
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    sendMessage(
      { text: prompt },
      {
        body: {
          conversationId: convId,
          mode: convMode,
          kbId: convKbId,
        },
      },
    );
  }

  function handleCreate(mode: "free" | "rag") {
    const kbId = mode === "rag" ? activeKbId : null;
    createConversation.mutate(
      { title: "新的对话", mode, kbId },
      {
        onSuccess: (conversation) => {
          setActiveConversationId(conversation.id);
          setMessages([]);
          refetchConversations();
          setMobileSidebarOpen(false);
        },
      },
    );
  }

  function selectConversation(conversation: ChatConversation) {
    setActiveConversationId(conversation.id);
    setMobileSidebarOpen(false);
  }

  function handleDeleteConversation(conversationId: string) {
    deleteConversation.mutate(
      { id: conversationId, action: "delete" },
      {
        onSuccess: () => {
          if (activeConversationId === conversationId) {
            setActiveConversationId(null);
            setMessages([]);
          }
        },
      },
    );
  }

  const effectiveMode = activeConversation?.mode ?? null;

  return (
    <main className="flex h-full min-h-0 flex-1 overflow-hidden">
      {/* ── 左侧会话列表（桌面端） ── */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-muted/20 md:flex">
        <SidebarContent
          isPending={createConversation.isPending}
          onCreate={handleCreate}
          ragConversations={ragConversations}
          freeConversations={freeConversations}
          activeConversationId={activeConversationId}
          onSelect={selectConversation}
          onDelete={handleDeleteConversation}
        />
      </aside>

      {/* ── 左侧会话列表（移动端抽屉） ── */}
      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="flex w-72 flex-col gap-0 p-0">
          <SheetHeader className="shrink-0 border-b px-4 py-3">
            <SheetTitle className="text-sm">对话列表</SheetTitle>
          </SheetHeader>
          <SidebarContent
            isPending={createConversation.isPending}
            onCreate={handleCreate}
            ragConversations={ragConversations}
            freeConversations={freeConversations}
            activeConversationId={activeConversationId}
            onSelect={selectConversation}
            onDelete={handleDeleteConversation}
          />
        </SheetContent>
      </Sheet>

      {/* ── 右侧聊天区域 ── */}
      <section className="flex min-w-0 flex-1 flex-col">
        {/* 顶部工具栏 */}
        <div className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          {/* 移动端菜单按钮 */}
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 md:hidden"
            onClick={() => setMobileSidebarOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          {activeConversation ? (
            <>
              <div
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg",
                  effectiveMode === "free"
                    ? "bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400"
                    : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400",
                )}
              >
                {effectiveMode === "free" ? (
                  <Zap className="size-4" />
                ) : (
                  <BookOpen className="size-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-sm font-semibold">
                  {activeConversation.title}
                </h1>
                <p className="truncate text-[11px] text-muted-foreground">
                  {effectiveMode === "rag"
                    ? activeKb
                      ? `知识问答 · ${activeKb.name}`
                      : "知识问答 · 全部知识库"
                    : "自由聊天"}
                </p>
              </div>
              {effectiveMode === "rag" && (
                <Select
                  value={activeConversation.kbId ?? activeKbId ?? "all"}
                  onValueChange={(v) => setActiveKbId(v === "all" ? null : v)}
                >
                  <SelectTrigger className="h-8 w-40 text-[11px]">
                    <Database className="size-3" />
                    <SelectValue placeholder="选择知识库" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全量知识库</SelectItem>
                    {kbs.map((kb) => (
                      <SelectItem key={kb.id} value={kb.id}>
                        {kb.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </>
          ) : (
            <>
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400">
                <Zap className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-sm font-semibold">自由对话</h1>
                <p className="truncate text-[11px] text-muted-foreground">
                  直接输入开始，消息发送后自动创建会话
                </p>
              </div>
            </>
          )}
        </div>

        {/* 消息列表 */}
        <div className="flex min-h-0 flex-1 flex-col">
          <ScrollArea className="flex-1 overflow-y-auto">
            <div className="flex min-h-full flex-col mx-auto max-w-3xl px-4 py-6">
              {/* 加载中 */}
              {isLoadingHistory && (
                <div className="flex flex-1 flex-col items-center justify-center">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                  <span className="mt-3 text-sm text-muted-foreground">
                    加载对话记录...
                  </span>
                </div>
              )}

              {/* 空状态：未选择对话 */}
              {!isLoadingHistory &&
                !activeConversationId &&
                messages.length === 0 && (
                  <div className="flex flex-1 flex-col items-center justify-center">
                    <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-violet-50 dark:from-emerald-950/20 dark:to-violet-950/20">
                      <Bot className="size-8 text-muted-foreground" />
                    </div>
                    <h2 className="mt-4 text-lg font-semibold">开始对话</h2>
                    <p className="mt-2 max-w-sm text-center text-sm text-muted-foreground">
                      直接在下方输入即可开启自由对话，或新建一个知识问答
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCreate("rag")}
                        disabled={createConversation.isPending}
                      >
                        <BookOpen className="mr-1.5 size-3.5" /> 知识问答
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCreate("free")}
                        disabled={createConversation.isPending}
                      >
                        <Zap className="mr-1.5 size-3.5" /> 自由聊天
                      </Button>
                    </div>
                  </div>
                )}

              {/* 空状态：新对话暂无消息 */}
              {!isLoadingHistory &&
                activeConversationId &&
                messages.length === 0 && (
                  <div className="flex flex-1 flex-col items-center justify-center">
                    <div
                      className={cn(
                        "flex size-14 items-center justify-center rounded-2xl",
                        effectiveMode === "free"
                          ? "bg-violet-50 dark:bg-violet-950/30"
                          : "bg-blue-50 dark:bg-blue-950/30",
                      )}
                    >
                      <MessageSquare
                        className={cn(
                          "size-7",
                          effectiveMode === "free"
                            ? "text-violet-500 dark:text-violet-400"
                            : "text-blue-500 dark:text-blue-400",
                        )}
                      />
                    </div>
                    <h2 className="mt-4 text-base font-semibold">
                      新对话已就绪
                    </h2>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {effectiveMode === "rag"
                        ? activeKb
                          ? `基于「${activeKb.name}」为你检索回答`
                          : "将检索全部知识库"
                        : "自由提问，随意畅聊"}
                    </p>
                  </div>
                )}

              {/* 消息气泡 */}
              {messages.length > 0 && (
                <div className="space-y-4">
                  {messages.map((message) => (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      citations={citationsMap[message.id]}
                      isLast={message === messages[messages.length - 1]}
                      streaming={isStreaming}
                    />
                  ))}
                  {isStreaming && status === "submitted" && (
                    <div className="flex items-center gap-2 px-12 text-xs text-muted-foreground">
                      <Loader2 className="size-3 animate-spin" />
                      AI 正在思考...
                    </div>
                  )}
                </div>
              )}

              {/* 错误提示 */}
              {error && (
                <div className="flex items-center justify-center py-4">
                  <div className="max-w-md rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive">
                    <p className="font-medium">请求失败</p>
                    <p className="mt-1 text-xs opacity-80">{error.message}</p>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        </div>

        {/* 输入区域 */}
        <div className="border-t bg-background px-4 py-3">
          <form
            ref={formRef}
            onSubmit={handleSend}
            className="mx-auto max-w-3xl"
          >
            <div className="flex items-end gap-2 rounded-xl border bg-muted/30 p-2 transition-colors focus-within:border-foreground/20 focus-within:bg-background">
              <Textarea
                name="prompt"
                ref={textareaRef}
                className="min-h-10 flex-1 resize-none border-0 bg-transparent p-2 text-sm shadow-none focus-visible:ring-0"
                placeholder={
                  !activeConversationId
                    ? "输入消息，直接开启自由对话..."
                    : effectiveMode === "rag"
                      ? "基于知识库提问..."
                      : "输入你的问题..."
                }
                rows={1}
                disabled={isStreaming || createConversation.isPending}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    formRef.current?.requestSubmit();
                  }
                }}
              />
              <div className="flex items-center gap-1">
                {isStreaming && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg text-xs"
                    onClick={stop}
                  >
                    停止
                  </Button>
                )}
                <Button
                  type="submit"
                  size="icon"
                  className="size-9 shrink-0 rounded-lg"
                  disabled={isStreaming || createConversation.isPending}
                >
                  <SendHorizontal className="size-4" />
                </Button>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
              {activeConversationId ? (
                <span className="flex items-center gap-1.5">
                  {effectiveMode === "rag" ? (
                    <>
                      <Database className="size-3" />
                      {activeKb ? activeKb.name : "全部知识库"}
                    </>
                  ) : (
                    <>
                      <Zap className="size-3" /> 自由模式
                    </>
                  )}
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <Zap className="size-3" /> 自由模式
                </span>
              )}
              <span>Enter 发送 · Shift+Enter 换行</span>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}

/* ─── 消息气泡 ────────────────────────────────────── */

function MessageBubble({
  message,
  citations,
  isLast,
  streaming,
}: {
  message: UIMessage;
  citations?: Citation[];
  isLast: boolean;
  streaming: boolean;
}) {
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(
    null,
  );
  const isUser = message.role === "user";
  const textContent =
    message.parts
      ?.map((part) => (part.type === "text" ? part.text : ""))
      .join("") || "";

  return (
    <>
      <div
        className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}
      >
        {!isUser && (
          <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400">
            <Bot className="size-3.5" />
          </div>
        )}
        <div
          className={cn(
            "max-w-[75%]",
            isUser
              ? "rounded-2xl rounded-br-md bg-primary px-3.5 text-primary-foreground"
              : "space-y-2",
          )}
        >
          {/* 消息内容 */}
          <div
            className={cn(
              "rounded-2xl px-3.5 py-2.5 text-sm leading-6",
              isUser ? "" : "rounded-bl-md border bg-card",
            )}
          >
            {renderContent(textContent, isLast && streaming && !isUser)}
          </div>

          {/* 引用来源列表 */}
          {!isUser && citations && citations.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pl-1">
              {citations.map((citation, index) => (
                <button
                  key={citation.id}
                  className="inline-flex items-center gap-1 rounded-md border bg-muted/50 px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={() => setSelectedCitation(citation)}
                >
                  <span className="flex size-4 items-center justify-center rounded bg-amber-100 text-[10px] font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    {index + 1}
                  </span>
                  <FileText className="size-3" />
                  <span className="max-w-[120px] truncate">
                    {citation.documentName}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        {isUser && (
          <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400">
            <User className="size-3.5" />
          </div>
        )}
      </div>

      {/* 引用详情弹窗 */}
      <Dialog
        open={!!selectedCitation}
        onOpenChange={(open) => !open && setSelectedCitation(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-5 text-muted-foreground" />
              <span className="truncate">{selectedCitation?.documentName}</span>
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2">
            <p className="text-xs font-medium text-muted-foreground">
              引用片段
            </p>
            <ScrollArea className="mt-2 max-h-[400px] rounded-lg border bg-muted/30 p-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {selectedCitation?.quote}
              </p>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ─── 对话条目（紧凑） ─────────────────────────────── */

function SidebarContent({
  isPending,
  onCreate,
  ragConversations,
  freeConversations,
  activeConversationId,
  onSelect,
  onDelete,
}: {
  isPending: boolean;
  onCreate: (mode: "free" | "rag") => void;
  ragConversations: ChatConversation[];
  freeConversations: ChatConversation[];
  activeConversationId: string | null;
  onSelect: (conversation: ChatConversation) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      {/* 新建对话 - 主操作 */}
      <div className="shrink-0 border-b p-2.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              className="w-full justify-between"
              size="sm"
              disabled={isPending}
            >
              <span className="flex items-center gap-2">
                <Plus className="size-4" /> 新建对话
              </span>
              <ChevronDown className="size-3.5 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[15rem]">
            <DropdownMenuItem className="gap-2" onClick={() => onCreate("rag")}>
              <BookOpen className="size-4 text-emerald-600 dark:text-emerald-400" />
              <div className="flex flex-col">
                <span className="text-sm">知识问答</span>
                <span className="text-[11px] text-muted-foreground">
                  基于知识库检索回答
                </span>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2" onClick={() => onCreate("free")}>
              <Zap className="size-4 text-violet-600 dark:text-violet-400" />
              <div className="flex flex-col">
                <span className="text-sm">自由聊天</span>
                <span className="text-[11px] text-muted-foreground">
                  不检索，直接对话
                </span>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* 统一滚动列表 + sticky 分组头 */}
      <ScrollArea className="min-h-0 flex-1">
        <div className="px-1.5 py-1.5">
          <ConversationGroup
            icon={
              <BookOpen className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            }
            label="知识问答"
            conversations={ragConversations}
            activeId={activeConversationId}
            onSelect={onSelect}
            onDelete={onDelete}
            emptyHint="暂无知识问答对话"
          />
          <ConversationGroup
            icon={
              <Zap className="size-3.5 text-violet-600 dark:text-violet-400" />
            }
            label="自由聊天"
            conversations={freeConversations}
            activeId={activeConversationId}
            onSelect={onSelect}
            onDelete={onDelete}
            emptyHint="暂无自由聊天对话"
          />
        </div>
      </ScrollArea>
    </>
  );
}

function ConversationGroup({
  icon,
  label,
  conversations,
  activeId,
  onSelect,
  onDelete,
  emptyHint,
}: {
  icon: React.ReactNode;
  label: string;
  conversations: ChatConversation[];
  activeId: string | null;
  onSelect: (conversation: ChatConversation) => void;
  onDelete: (id: string) => void;
  emptyHint: string;
}) {
  return (
    <div className="mb-1">
      <div className="sticky top-0 z-10 flex items-center gap-1.5 bg-muted/60 px-2 py-1.5 backdrop-blur-sm">
        {icon}
        <span className="text-xs font-semibold">{label}</span>
        {conversations.length > 0 && (
          <span className="text-[10px] text-muted-foreground/60">
            {conversations.length}
          </span>
        )}
      </div>
      <div className="space-y-0.5 pt-0.5">
        {conversations.length === 0 ? (
          <p className="px-2 py-3 text-center text-[11px] text-muted-foreground/50">
            {emptyHint}
          </p>
        ) : (
          conversations.map((c) => (
            <ConversationItem
              key={c.id}
              conversation={c}
              active={c.id === activeId}
              onSelect={() => onSelect(c)}
              onDelete={() => onDelete(c.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function ConversationItem({
  conversation,
  active,
  onSelect,
  onDelete,
}: {
  conversation: ChatConversation;
  active: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "group flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 transition-colors",
        active ? "bg-background shadow-sm" : "hover:bg-background/60",
      )}
      onClick={onSelect}
    >
      <MessageSquare
        className={cn(
          "size-3.5 shrink-0",
          active ? "text-foreground" : "text-muted-foreground/60",
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium leading-snug">
          {conversation.title}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground/60">
          <span className="shrink-0">
            {formatRelativeTime(conversation.updatedAt)}
          </span>
          {conversation.messageCount > 0 && (
            <>
              <span>·</span>
              <span className="shrink-0">{conversation.messageCount} 条</span>
            </>
          )}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="size-5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
      >
        <Trash2 className="size-3 text-muted-foreground" />
      </Button>
    </div>
  );
}

function formatRelativeTime(iso: string) {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} 小时前`;
  const day = Math.floor(hour / 24);
  if (day < 7) return `${day} 天前`;
  return date.toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" });
}

/* ─── 内容渲染（引用标记） ────────────────────────── */

function renderContent(content: string, showCursor = false) {
  if (!content && showCursor) {
    return (
      <span className="ml-0.5 inline-block size-1.5 animate-pulse rounded-full bg-foreground" />
    );
  }

  const parts = content.split(/(\[\d+\])/g);
  return (
    <>
      {parts.map((part, index) =>
        /^\[\d+\]$/.test(part) ? (
          <Tooltip key={index}>
            <TooltipTrigger asChild>
              <button className="mx-0.5 inline-flex size-5 items-center justify-center rounded bg-amber-100 text-[10px] font-medium text-amber-800 transition-colors hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:hover:bg-amber-900">
                {part.replace(/[\[\]]/g, "")}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs text-xs">
              <p>引用来源 {part.replace(/[\[\]]/g, "")}</p>
            </TooltipContent>
          </Tooltip>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
      {showCursor && (
        <span className="ml-0.5 inline-block size-1.5 animate-pulse rounded-full bg-foreground" />
      )}
    </>
  );
}
