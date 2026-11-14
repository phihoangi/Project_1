import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  UserCheck,
  ArrowRight,
  Waves,
  CalendarCheck,
  Wrench,
  BookOpenCheck,
  BarChart3,
  Sparkles,
  Lock,
  Mail,
  Loader2,
  Building2,
} from "lucide-react";
import { UserInfo, apiFetch, setStoredAuth } from "../api/client";

interface LoginProps {
  onLoginSuccess: (u: UserInfo) => void;
}

function getAccountZoneMeta(acc: UserInfo) {
  if (acc.role === "manager") {
    return {
      zoneLabel: "Ban Quản Lý",
      badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
      avatarClass: "bg-gradient-to-br from-purple-600 to-indigo-700 text-white",
      cardHover: "hover:border-purple-400 hover:bg-purple-50/30",
      subtitle:
        "Giám sát lịch đặt toàn khu, điều phối kỹ thuật viên & phê duyệt báo cáo vận hành",
    };
  }

  const z = (acc.zone || "").toLowerCase();
  if (z.includes("ngọc trai") || z.includes("ngoc trai")) {
    return {
      zoneLabel: "Ngọc Trai",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
      avatarClass: "bg-gradient-to-br from-amber-500 to-orange-600 text-white",
      cardHover: "hover:border-amber-400 hover:bg-amber-50/30",
      subtitle: `Biệt thự đảo ${acc.building || "NT"} • Đặc quyền Vườn nướng BBQ Ngọc Trai & toàn khu`,
    };
  }
  if (z.includes("ruby")) {
    return {
      zoneLabel: "Ruby",
      badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
      avatarClass: "bg-gradient-to-br from-rose-500 to-pink-600 text-white",
      cardHover: "hover:border-rose-400 hover:bg-rose-50/30",
      subtitle: `Tòa ${acc.building || "R1"} • Đặc quyền Bể bơi bốn mùa mái kính Ruby & sân thể thao`,
    };
  }
  if (z.includes("sapphire 1") || z === "s1") {
    return {
      zoneLabel: "Sapphire 1",
      badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
      avatarClass: "bg-gradient-to-br from-sky-500 to-blue-600 text-white",
      cardHover: "hover:border-sky-400 hover:bg-sky-50/30",
      subtitle: `Tòa ${acc.building || "S1"} • Cụm sân thể thao liên hoàn, BBQ Biển Hồ & bể bơi ngoài trời`,
    };
  }
  return {
    zoneLabel: "Sapphire 2",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    avatarClass: "bg-gradient-to-br from-indigo-500 to-sky-600 text-white",
    cardHover: "hover:border-indigo-400 hover:bg-indigo-50/30",
    subtitle: `Tòa ${acc.building || "S2"} • Cụm sân cầu lông, bóng rổ S2, BBQ & dịch vụ cư dân 24/7`,
  };
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<UserInfo[]>([]);
  const [email, setEmail] = useState("an.s203@oceanpark.demo");
  const [password, setPassword] = useState("demo123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<UserInfo[]>("/api/auth/demo-accounts")
      .then((list) => setAccounts(list.slice(0, 6)))
      .catch(() => {});
  }, []);

  const handleQuickSelect = async (userId: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{ access_token: string; user: UserInfo }>(
        "/api/auth/switch",
        {
          method: "POST",
          body: JSON.stringify({ user_id: userId }),
        }
      );
      setStoredAuth(res.access_token, res.user);
      onLoginSuccess(res.user);
      navigate("/chat");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{ access_token: string; user: UserInfo }>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password }),
        }
      );
      setStoredAuth(res.access_token, res.user);
      onLoginSuccess(res.user);
      navigate("/chat");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const featureHighlights = [
    {
      icon: CalendarCheck,
      title: "Đặt tiện ích tự động",
      desc: "Kiểm tra lịch trống 9 cụm tiện ích & đặt chỗ qua hội thoại tự nhiên",
      color: "text-sky-300 bg-sky-500/15 border-sky-400/25",
    },
    {
      icon: Wrench,
      title: "Phản ánh kỹ thuật 24/7",
      desc: "AI tự động phân loại hạng mục, độ ưu tiên & điều phối kỹ thuật viên",
      color: "text-amber-300 bg-amber-500/15 border-amber-400/25",
    },
    {
      icon: BookOpenCheck,
      title: "Hỏi đáp nội quy BM25 RAG",
      desc: "Truy xuất chuẩn xác Sổ tay Cư dân kèm trích dẫn điều khoản",
      color: "text-emerald-300 bg-emerald-500/15 border-emerald-400/25",
    },
    {
      icon: BarChart3,
      title: "Báo cáo Grounded SQL",
      desc: "Tổng hợp số liệu vận hành trung thực 100% từ cơ sở dữ liệu thực",
      color: "text-purple-300 bg-purple-500/15 border-purple-400/25",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-sky-950 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="max-w-6xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/15">
        {/* Top Hero Visual Header: Thành phố Biển hồ Thông minh */}
        <div className="relative bg-gradient-to-r from-sky-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 overflow-hidden">
          {/* Decorative Coastal Waves SVG Background */}
          <div className="absolute inset-0 opacity-15 pointer-events-none">
            <svg
              className="w-full h-full"
              viewBox="0 0 1200 300"
              fill="none"
               preserveAspectRatio="none"
            >
              <path
                d="M0 180 C300 260 600 100 900 180 C1050 220 1150 160 1200 180 L1200 300 L0 300 Z"
                fill="url(#oceanGrad)"
              />
              <defs>
                <linearGradient id="oceanGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#2dd4bf" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/15 border border-sky-300/30 text-sky-200 text-xs font-semibold mb-3">
                <Waves className="w-3.5 h-3.5 text-sky-300" />
                <span>Vinhomes Ocean Park 1 — Thành phố Biển hồ Thông minh</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                Hệ thống AI Agent Dịch vụ Cư dân & Quản trị Vận hành
              </h1>
              <p className="text-xs sm:text-sm text-sky-100/85 mt-2 leading-relaxed">
                Kiến trúc Hybrid AI kết hợp <strong>LangGraph Orchestration</strong>,{" "}
                <strong>Function Calling</strong>, <strong>BM25 Knowledge RAG</strong> và cơ chế{" "}
                <strong>Human-in-the-loop Confirmation</strong> đảm bảo an toàn dữ liệu tuyệt đối.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:w-[460px] shrink-0">
              {featureHighlights.map((f, idx) => {
                const Icon = f.icon;
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-white/8 backdrop-blur-xs border border-white/12 p-3 flex items-start gap-2.5"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${f.color}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white leading-snug">
                        {f.title}
                      </div>
                      <div className="text-[11px] text-slate-300 leading-tight mt-0.5">
                        {f.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content Grid: Left 1-Click Demo Cards, Right Manual Login */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: 1-Click Demo Account Cards */}
          <div className="lg:col-span-7 p-6 sm:p-8 bg-slate-50/70 border-b lg:border-b-0 lg:border-r border-slate-200/80">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Trải nghiệm 1-Click (UC-01)</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  Chọn nhanh tài khoản Cư dân hoặc Ban Quản Lý
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mỗi tài khoản gắn liền với phân khu (Sapphire 1, Sapphire 2, Ruby, Ngọc Trai) và quyền hạn riêng biệt:
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {accounts.map((acc) => {
                const meta = getAccountZoneMeta(acc);
                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickSelect(acc.id)}
                    className={`w-full text-left p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs transition-all duration-150 flex items-center justify-between gap-3 group cursor-pointer disabled:opacity-60 ${meta.cardHover}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-xs shadow-xs shrink-0 ${meta.avatarClass}`}
                      >
                        {acc.role === "manager" ? (
                          <ShieldCheck className="w-5 h-5" />
                        ) : (
                          <UserCheck className="w-5 h-5" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="font-bold text-sm text-slate-900">
                            {acc.full_name}
                          </span>
                          {acc.apartment_code && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-mono font-bold">
                              {acc.apartment_code}
                            </span>
                          )}
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${meta.badgeClass}`}
                          >
                            {meta.zoneLabel}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 truncate">
                          {meta.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 text-xs font-semibold text-slate-400 group-hover:text-indigo-600 transition">
                      <span className="hidden sm:inline">Vào phiên</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Standard Email & Password Login Form */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-white">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold mb-3">
                <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>Xác thực JWT tiêu chuẩn</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 mb-1">
                Đăng nhập bằng Email
              </h2>
              <p className="text-xs text-slate-500 mb-5">
                Mật khẩu mặc định cho mọi tài khoản demo:{" "}
                <code className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded font-mono font-semibold">
                  demo123
                </code>
              </p>

              {error && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleFormLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Địa chỉ Email cư dân / BQL
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="an.s203@oceanpark.demo"
                      className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none transition"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white font-bold py-3 text-sm shadow-md shadow-indigo-600/20 transition cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xác thực...</span>
                    </>
                  ) : (
                    <>
                      <span>Đăng nhập hệ thống</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100 text-[11px] text-slate-400 leading-relaxed">
              <div className="font-semibold text-slate-600 mb-1">
                Bảo mật ngữ cảnh thực thi (FR-02):
              </div>
              Hệ thống truyền trực tiếp{" "}
              <code className="text-slate-600 bg-slate-100 px-1 rounded">user_id</code>,{" "}
              <code className="text-slate-600 bg-slate-100 px-1 rounded">role</code> và{" "}
              <code className="text-slate-600 bg-slate-100 px-1 rounded">apartment_id</code>{" "}
              từ JWT phía Server vào <code className="text-slate-600 bg-slate-100 px-1 rounded">RunnableConfig</code> của AI Agent, ngăn chặn giả mạo danh tính qua prompt.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
