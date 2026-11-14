import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Bot,
  User,
  Terminal,
  Sparkles,
  RotateCcw,
  Loader2,
  Calendar,
  BookOpen,
  Wrench,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Cpu,
  ShieldCheck,
} from "lucide-react";
import {
  ChatResponse,
  PendingAction,
  UserInfo,
  apiFetch,
} from "../../api/client";
import { ConfirmCard } from "../../components/ConfirmCard";

interface MessageItem {
  id: string;
  sender: "user" | "assistant";
  text: string;
  pending?: PendingAction | null;
  toolTrace?: Array<Record<string, any>>;
  timestamp: string;
}

interface ChatPageProps {
  user: UserInfo;
}

interface PromptCategory {
  id: string;
  label: string;
  icon: React.ElementType;
  badgeColor: string;
  prompts: string[];
}

function renderInlineFormatting(line: string): React.ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/70 font-mono text-[12px] font-semibold"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function FormattedAssistantReply({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-800">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h4
              key={idx}
              className="text-xs sm:text-sm font-extrabold text-indigo-950 pt-2 pb-0.5"
            >
              {renderInlineFormatting(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
          const clean = trimmed.replace(/^#+\s*/, "");
          return (
            <h3
              key={idx}
              className="text-sm sm:text-base font-extrabold text-slate-900 pt-2 pb-1 border-b border-slate-200/70"
            >
              {renderInlineFormatting(clean)}
            </h3>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("• ") || trimmed.startsWith("* ")) {
          const content = trimmed.slice(2);
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
              <div className="flex-1">{renderInlineFormatting(content)}</div>
            </div>
          );
        }
        return <div key={idx}>{renderInlineFormatting(rawLine)}</div>;
      })}
    </div>
  );
}

export const ChatPage: React.FC<ChatPageProps> = ({ user }) => {
  const [threadId, setThreadId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTrace, setShowTrace] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("booking");
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const promptCategories: PromptCategory[] =
    user.role === "manager"
      ? [
          {
            id: "lookup",
            label: "Tra cứu & Quản lý",
            icon: ClipboardList,
            badgeColor: "text-purple-700 bg-purple-50 border-purple-200",
            prompts: [
              "Tổng hợp báo cáo tình hình sử dụng tiện ích và xử lý phản ánh trong tuần này",
              "Xem danh sách phiếu bảo trì hiện tại",
              "Phân công KTV 1 xử lý phiếu TK-0201",
              "Cập nhật trạng thái phiếu TK-0201 sang đang xử lý",
            ],
          },
          {
            id: "rules",
            label: "Hỏi nội quy khu đô thị",
            icon: BookOpen,
            badgeColor: "text-emerald-700 bg-emerald-50 border-emerald-200",
            prompts: [
              "Quy định khung giờ thi công sửa chữa căn hộ như thế nào?",
              "Quy định sử dụng và hủy lịch vườn nướng BBQ Biển Hồ ra sao?",
              "Cư dân nuôi thú cưng cần tuân thủ những điều khoản nào?",
            ],
          },
          {
            id: "booking",
            label: "Đặt sân & Tiện ích",
            icon: Calendar,
            badgeColor: "text-sky-700 bg-sky-50 border-sky-200",
            prompts: [
              "Kiểm tra lịch trống sân cầu lông tối mai lúc 19:00",
              "Danh sách các tiện ích thể thao và bể bơi trong khu đô thị",
            ],
          },
          {
            id: "ticket",
            label: "Gửi phiếu bảo trì",
            icon: Wrench,
            badgeColor: "text-amber-700 bg-amber-50 border-amber-200",
            prompts: [
              "Đèn chiếu sáng hành lang tầng 5 tòa S2.03 bị nhấp nháy",
              "Khu vực chòi nướng BBQ 02 bị rò nước ở bồn rửa",
            ],
          },
        ]
      : [
          {
            id: "booking",
            label: "Đặt sân & Tiện ích",
            icon: Calendar,
            badgeColor: "text-sky-700 bg-sky-50 border-sky-200",
            prompts: [
              "Tối mai lúc 19:00 sân cầu lông còn trống không?",
              "Đặt sân cầu lông số 2 lúc 19h tối mai trong 1 tiếng",
              "Đặt sân cầu lông số 1 lúc 19:00 ngày mai trong 1 tiếng",
              "Chiều thứ Bảy tuần này vườn nướng BBQ còn chòi nào trống lúc 17:00 không?",
            ],
          },
          {
            id: "rules",
            label: "Hỏi nội quy khu đô thị",
            icon: BookOpen,
            badgeColor: "text-emerald-700 bg-emerald-50 border-emerald-200",
            prompts: [
              "Cuối tuần ngày Chủ nhật khoan tường sửa căn hộ có được không?",
              "Tôi mang chó cảnh vào vườn nướng BBQ có được không?",
              "Quy định hủy lịch đặt sân thể thao và vườn nướng BBQ trước bao lâu?",
            ],
          },
          {
            id: "ticket",
            label: "Gửi phiếu bảo trì",
            icon: Wrench,
            badgeColor: "text-amber-700 bg-amber-50 border-amber-200",
            prompts: [
              "Đèn pha ở sân bóng rổ 1 gần tòa S2.03 bị cháy không sáng",
              "Khu BBQ bị hỏng vòi nước rồi",
              "Hành lang tầng 12 tòa S2.03 có bóng đèn trần bị hỏng",
            ],
          },
          {
            id: "lookup",
            label: "Tra cứu & Quản lý",
            icon: ClipboardList,
            badgeColor: "text-indigo-700 bg-indigo-50 border-indigo-200",
            prompts: [
              "Xem lịch đã đặt của tôi",
              "Xem danh sách phiếu bảo trì của tôi",
              "Khu đô thị có những tiện ích thể thao và bể bơi nào?",
            ],
          },
        ];

  useEffect(() => {
    setThreadId(null);
    setActiveCategory(user.role === "manager" ? "lookup" : "booking");
    setExpandedTraces({});
    setMessages([
      {
        id: "welcome",
        sender: "assistant",
        text:
          user.role === "manager"
            ? `Xin chào **${user.full_name}** (Vai trò: **Ban Quản Lý Vinhomes Ocean Park 1**)! Tôi có thể hỗ trợ bạn:\n- **Tra cứu & điều phối phiếu bảo trì** (phân công kỹ thuật viên, cập nhật tiến độ xử lý)\n- **Tổng hợp báo cáo vận hành tuần** trực tiếp từ số liệu Grounded SQL\n- **Tra cứu Sổ tay nội quy** và tình trạng khai thác các cụm tiện ích toàn khu.`
            : `Xin chào cư dân **${user.full_name}** (Căn hộ **${user.apartment_code}** — Phân khu **${user.zone?.toUpperCase()}**)! Tôi là Trợ lý AI Khu đô thị Vinhomes Ocean Park 1:\n- **Đặt lịch tiện ích:** Sân cầu lông, Tennis, Pickleball, Bóng rổ, Vườn nướng BBQ\n- **Hỏi đáp Nội quy (BM25 RAG):** Giờ thi công, thú cưng, thẻ cư dân, biểu phí\n- **Gửi phiếu phản ánh / bảo trì:** Tự động phân loại hạng mục & mức độ ưu tiên.`,
        timestamp: new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);
  }, [user.id, user.role, user.full_name, user.apartment_code, user.zone]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const toggleMessageTrace = (msgId: string) => {
    setExpandedTraces((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const sendMessage = async (textToSend?: string) => {
    const msg = (textToSend ?? input).trim();
    if (!msg || loading) return;

    const userMsg: MessageItem = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: msg,
      timestamp: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setMessages((prev) => [
      ...prev.map((m) => ({ ...m, pending: null })),
      userMsg,
    ]);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const res = await apiFetch<ChatResponse>("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          thread_id: threadId,
          message: msg,
        }),
      });
      setThreadId(res.thread_id);
      const botMsg: MessageItem = {
        id: `b-${Date.now()}`,
        sender: "assistant",
        text: res.reply,
        pending: res.pending_action,
        toolTrace: res.tool_trace,
        timestamp: new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: "assistant",
          text: `Lỗi kết nối: ${e.message}`,
          timestamp: new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (approved: boolean) => {
    if (!threadId || loading) return;
    setLoading(true);
    try {
      const res = await apiFetch<ChatResponse>("/api/chat/confirm", {
        method: "POST",
        body: JSON.stringify({
          thread_id: threadId,
          approved,
        }),
      });
      setMessages((prev) => [
        ...prev.map((m) => ({ ...m, pending: null })),
        {
          id: `conf-${Date.now()}`,
          sender: "assistant",
          text: res.reply,
          pending: res.pending_action,
          toolTrace: res.tool_trace,
          timestamp: new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const currentCategoryObj =
    promptCategories.find((c) => c.id === activeCategory) || promptCategories[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-148px)] min-h-[600px]">
      {/* Main Chat Window */}
      <div
        className={`${
          showTrace ? "lg:col-span-8" : "lg:col-span-12"
        } flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden`}
      >
        {/* Chat Header */}
        <div className="px-4 py-3 border-b border-slate-200/80 bg-gradient-to-r from-slate-50 via-white to-sky-50/40 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/20">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs sm:text-sm text-slate-900">
                  Trợ lý AI Điều phối Dịch vụ & Nội quy Ocean Park 1
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" />
                  NFR-02 Safe Write
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Phiên hội thoại:{" "}
                <code className="bg-slate-100 text-indigo-700 px-1.5 py-0.5 rounded font-mono font-semibold">
                  {threadId || "khởi tạo mới"}
                </code>{" "}
                • Kết hợp Function Calling, BM25 RAG & Human-in-the-loop
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                showTrace
                  ? "bg-indigo-50 border-indigo-200 text-indigo-700 shadow-2xs"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Tool Trace</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setThreadId(null);
                setExpandedTraces({});
                setMessages((prev) => prev.slice(0, 1));
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* Categorized Quick-Prompt Bar */}
        <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200/70 space-y-2">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Gợi ý:
            </span>
            {promptCategories.map((cat) => {
              const Icon = cat.icon;
              const isActive = cat.id === currentCategoryObj.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                    isActive
                      ? `${cat.badgeColor} shadow-2xs`
                      : "bg-white text-slate-600 border-slate-200/80 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Prompt Chips within Selected Category */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {currentCategoryObj.prompts.map((q, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="text-xs bg-white hover:bg-indigo-50/80 text-slate-700 hover:text-indigo-700 border border-slate-200/90 hover:border-indigo-300 rounded-full px-3 py-1 whitespace-nowrap transition shadow-2xs cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-gradient-to-b from-white to-slate-50/40">
          {messages.map((m) => {
            const hasTools = m.toolTrace && m.toolTrace.length > 0;
            const isTraceOpen = !!expandedTraces[m.id];

            return (
              <div
                key={m.id}
                className={`flex gap-3 ${
                  m.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {m.sender === "assistant" && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3.5 shadow-2xs ${
                    m.sender === "user"
                      ? "bg-gradient-to-r from-indigo-600 to-sky-600 text-white rounded-br-xs"
                      : "bg-white text-slate-800 rounded-bl-xs border border-slate-200/90"
                  }`}
                >
                  {m.sender === "user" ? (
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {m.text}
                    </div>
                  ) : (
                    <FormattedAssistantReply text={m.text} />
                  )}

                  {/* Inline Human-in-the-loop ConfirmCard */}
                  {m.pending && (
                    <ConfirmCard
                      pending={m.pending}
                      loading={loading}
                      onConfirm={handleConfirm}
                    />
                  )}

                  {/* Inline Collapsible Tool Trace Inspector Badge */}
                  {m.sender === "assistant" && hasTools && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => toggleMessageTrace(m.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/80 text-[11px] font-semibold transition cursor-pointer"
                      >
                        <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                        <span>
                          Đã thực thi {m.toolTrace!.length} công cụ:{" "}
                          {m.toolTrace!
                            .map((t) => t.tool)
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                        {isTraceOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {isTraceOpen && (
                        <div className="mt-2 rounded-xl bg-slate-900 text-slate-100 p-3 space-y-2 text-[11px] font-mono border border-slate-800">
                          {m.toolTrace!.map((tr, tIdx) => (
                            <div
                              key={tIdx}
                              className="pb-2 last:pb-0 border-b last:border-b-0 border-slate-800 space-y-1"
                            >
                              <div className="text-amber-300 font-bold flex items-center gap-1.5">
                                <span>⚡ Tool: {tr.tool}</span>
                              </div>
                              {tr.args && (
                                <div className="text-sky-200 break-words">
                                  Tham số: {JSON.stringify(tr.args)}
                                </div>
                              )}
                              {tr.result && (
                                <pre className="text-[10px] text-emerald-300 bg-slate-950 p-2 rounded-lg overflow-x-auto max-h-36">
                                  {JSON.stringify(tr.result, null, 2)}
                                </pre>
                              )}
                              {tr.output_preview && (
                                <pre className="text-[10px] text-emerald-300 bg-slate-950 p-2 rounded-lg overflow-x-auto">
                                  {tr.output_preview}
                                </pre>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    className={`text-[10px] mt-2 flex items-center justify-end gap-1 ${
                      m.sender === "user" ? "text-sky-100" : "text-slate-400"
                    }`}
                  >
                    <span>{m.timestamp}</span>
                  </div>
                </div>

                {m.sender === "user" && (
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2.5 text-xs text-indigo-700 font-semibold bg-indigo-50/80 border border-indigo-200/60 rounded-xl px-3.5 py-2.5 w-fit">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>AI Agent đang phân tích ý định và gọi công cụ nghiệp vụ...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3.5 border-t border-slate-200/80 bg-white flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            disabled={loading}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập yêu cầu bằng tiếng Việt tự nhiên (VD: Đặt sân cầu lông 2 lúc 19h tối mai)..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none transition"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white font-bold px-4 py-2.5 text-sm shadow-sm shadow-indigo-600/20 transition disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Gửi yêu cầu</span>
          </button>
        </form>
      </div>

      {/* Right Panel: Transparent Tool Calling & RAG Trace */}
      {showTrace && (
        <div className="lg:col-span-4 flex flex-col bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
            <div className="flex items-center gap-2 font-bold text-xs text-emerald-400">
              <Terminal className="w-4 h-4" />
              <span>Nhật ký Công cụ & Truy vấn (Tool Trace)</span>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              Grounded NFR-01
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs font-mono">
            {messages
              .filter((m) => m.toolTrace && m.toolTrace.length > 0)
              .slice(-5)
              .map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-2"
                >
                  <div className="text-[10px] text-slate-400 flex items-center justify-between">
                    <span>Lượt phản hồi lúc {m.timestamp}</span>
                    <span className="text-indigo-400">
                      {m.toolTrace?.length} lệnh
                    </span>
                  </div>
                  {m.toolTrace?.map((tr, idx) => (
                    <div key={idx} className="space-y-1 pt-1 border-t border-slate-800/80 first:border-t-0 first:pt-0">
                      <div className="text-amber-300 font-bold">
                        ⚡ Tool: {tr.tool}
                      </div>
                      {tr.args && (
                        <div className="text-slate-300 break-words">
                          Args: {JSON.stringify(tr.args)}
                        </div>
                      )}
                      {tr.result && (
                        <pre className="text-[11px] text-emerald-300 bg-slate-900 p-2 rounded-lg overflow-x-auto max-h-44">
                          {JSON.stringify(tr.result, null, 2)}
                        </pre>
                      )}
                      {tr.output_preview && (
                        <pre className="text-[11px] text-emerald-300 bg-slate-900 p-2 rounded-lg overflow-x-auto">
                          {tr.output_preview}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              ))}

            {messages.every((m) => !m.toolTrace || m.toolTrace.length === 0) && (
              <div className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-4 text-slate-400 text-xs leading-relaxed font-sans space-y-2">
                <div className="font-bold text-slate-200 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-sky-400" />
                  <span>Giám sát Thực thi Minh bạch</span>
                </div>
                <p>
                  Mỗi khi bạn gửi câu hỏi, các lệnh gọi công cụ SQL (
                  <code className="text-sky-300">check_availability</code>,{" "}
                  <code className="text-sky-300">create_booking</code>,{" "}
                  <code className="text-sky-300">create_ticket</code>,{" "}
                  <code className="text-sky-300">get_operational_statistics</code>) và truy xuất RAG (
                  <code className="text-emerald-300">search_regulations</code>) sẽ hiển thị chi tiết tham số và kết quả trả về tại đây.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
