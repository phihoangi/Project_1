import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Bot,
  User,
  Terminal,
  Sparkles,
  RotateCcw,
  Loader2,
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

export const ChatPage: React.FC<ChatPageProps> = ({ user }) => {
  const [threadId, setThreadId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTrace, setShowTrace] = useState(true);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Reset thread when switching demo user
    setThreadId(null);
    setMessages([
      {
        id: "welcome",
        sender: "assistant",
        text:
          user.role === "manager"
            ? `Xin chào **${user.full_name}** (Vai trò: **Ban Quản Lý**)! Tôi có thể hỗ trợ bạn tra cứu danh sách phiếu bảo trì, phân công kỹ thuật viên, cập nhật trạng thái phiếu hoặc tổng hợp báo cáo vận hành tuần từ CSDL.`
            : `Xin chào cư dân **${user.full_name}** (Căn hộ **${user.apartment_code}** — Phân khu **${user.zone?.toUpperCase()}**)! Tôi có thể giúp bạn tra cứu & đặt sân thể thao/vườn nướng BBQ, giải đáp Sổ tay nội quy khu đô thị (RAG) hoặc gửi phiếu yêu cầu bảo trì/phản ánh.`,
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

  const quickPrompts =
    user.role === "manager"
      ? [
          "Tổng hợp báo cáo tình hình sử dụng tiện ích và xử lý phản ánh trong tuần này",
          "Xem danh sách phiếu bảo trì hiện tại",
          "Phân công KTV 1 xử lý phiếu TK-0201",
          "Cập nhật trạng thái phiếu TK-0201 sang đang xử lý",
          "Quy định khung giờ thi công sửa chữa căn hộ như thế nào?",
        ]
      : [
          "Tối mai lúc 19:00 sân cầu lông còn trống không?",
          "Đặt sân cầu lông số 2 lúc 19h tối mai trong 1 tiếng",
          "Đặt sân cầu lông số 1 lúc 19:00 ngày mai trong 1 tiếng",
          "Cuối tuần ngày Chủ nhật khoan tường sửa căn hộ có được không?",
          "Tôi mang chó cảnh vào vườn nướng BBQ có được không?",
          "Đèn pha ở sân bóng rổ 1 gần tòa S2.03 bị cháy không sáng",
          "Khu BBQ bị hỏng vòi nước rồi",
          "Xem lịch đã đặt của tôi",
        ];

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
    setMessages((prev) =>
      prev.map((m) => ({ ...m, pending: null })).concat(userMsg)
    );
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
      setMessages((prev) =>
        prev
          .map((m) => ({ ...m, pending: null }))
          .concat({
            id: `conf-${Date.now()}`,
            sender: "assistant",
            text: res.reply,
            pending: res.pending_action,
            toolTrace: res.tool_trace,
            timestamp: new Date().toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          })
      );
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-140px)] min-h-[560px]">
      {/* Main Chat Window */}
      <div className="lg:col-span-8 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Chat Header */}
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm text-slate-900">
                AI Agent Điều phối Dịch vụ Cư dân & Nội quy
              </div>
              <div className="text-[11px] text-slate-500">
                Phiên:{" "}
                <code className="bg-slate-200/70 px-1 rounded">
                  {threadId || "mới"}
                </code>{" "}
                • Mọi thao tác ghi CSDL đều qua bước xác nhận (NFR-02)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                showTrace
                  ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                  : "bg-white border-slate-200 text-slate-600"
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Tool Trace
            </button>
            <button
              type="button"
              onClick={() => {
                setThreadId(null);
                setMessages((prev) => prev.slice(0, 1));
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Làm mới
            </button>
          </div>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="px-4 py-2 bg-slate-50/60 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(q)}
              className="text-[11px] bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-300 rounded-full px-3 py-1 whitespace-nowrap transition cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${
                m.sender === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.sender === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.sender === "user"
                    ? "bg-indigo-600 text-white rounded-br-none"
                    : "bg-slate-100 text-slate-800 rounded-bl-none border border-slate-200"
                }`}
              >
                <div className="whitespace-pre-wrap">{m.text}</div>

                {m.pending && (
                  <ConfirmCard
                    pending={m.pending}
                    loading={loading}
                    onConfirm={handleConfirm}
                  />
                )}

                <div
                  className={`text-[10px] mt-1.5 ${
                    m.sender === "user" ? "text-indigo-200" : "text-slate-400"
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>

              {m.sender === "user" && (
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-indigo-600 font-medium px-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>AI Agent đang phân tích và gọi công cụ nghiệp vụ...</span>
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
          className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            disabled={loading}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập yêu cầu bằng tiếng Việt tự nhiên (VD: Đặt sân cầu lông 2 lúc 19h tối mai)..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 text-sm shadow transition disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Gửi</span>
          </button>
        </form>
      </div>

      {/* Right Panel: Transparent Tool Calling & RAG Trace */}
      {showTrace && (
        <div className="lg:col-span-4 flex flex-col bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-xs text-emerald-400">
              <Terminal className="w-4 h-4" />
              <span>Nhật ký Công cụ & Truy vấn (Tool Trace)</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">
              Groundedness NFR-01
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
                  <div className="text-[10px] text-slate-400">
                    Lượt phản hồi lúc {m.timestamp}:
                  </div>
                  {m.toolTrace?.map((tr, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="text-amber-300 font-bold">
                        ⚡ Tool: {tr.tool}
                      </div>
                      {tr.args && (
                        <div className="text-slate-300 break-words">
                          Args: {JSON.stringify(tr.args)}
                        </div>
                      )}
                      {tr.result && (
                        <pre className="text-[11px] text-emerald-300 bg-slate-900 p-2 rounded overflow-x-auto max-h-44">
                          {JSON.stringify(tr.result, null, 2)}
                        </pre>
                      )}
                      {tr.output_preview && (
                        <pre className="text-[11px] text-emerald-300 bg-slate-900 p-2 rounded overflow-x-auto">
                          {tr.output_preview}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              ))}

            {messages.every((m) => !m.toolTrace || m.toolTrace.length === 0) && (
              <div className="text-slate-500 text-xs leading-relaxed">
                Khi bạn đặt câu hỏi, các lệnh gọi công cụ SQL (
                <code>check_availability</code>, <code>create_booking</code>,{" "}
                <code>create_ticket</code>,{" "}
                <code>get_operational_statistics</code>) và truy xuất RAG (
                <code>search_regulations</code>) sẽ hiển thị trực tiếp tại đây để
                kiểm chứng tính đúng đắn.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

