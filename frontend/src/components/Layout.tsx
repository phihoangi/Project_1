import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  MessageSquare,
  Calendar,
  Wrench,
  Building2,
  BarChart3,
  FileText,
  LogOut,
  Sparkles,
  Waves,
  ShieldCheck,
  Home,
  ChevronDown,
} from "lucide-react";
import {
  UserInfo,
  apiFetch,
  clearStoredAuth,
  setStoredAuth,
} from "../api/client";

interface LayoutProps {
  user: UserInfo;
  onUserChange: (u: UserInfo | null) => void;
  children: React.ReactNode;
}

function getZoneBadgeStyle(zone?: string | null, role?: string) {
  if (role === "manager") {
    return {
      label: "Ban Quản Lý",
      className: "bg-purple-100 text-purple-800 border-purple-200",
    };
  }
  const z = (zone || "").toLowerCase();
  if (z.includes("ngọc trai") || z.includes("ngoc trai")) {
    return {
      label: "Ngọc Trai",
      className: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  if (z.includes("ruby")) {
    return {
      label: "Ruby",
      className: "bg-rose-100 text-rose-800 border-rose-200",
    };
  }
  if (z.includes("sapphire 1") || z === "s1") {
    return {
      label: "Sapphire 1",
      className: "bg-sky-100 text-sky-800 border-sky-200",
    };
  }
  if (z.includes("sapphire 2") || z === "s2") {
    return {
      label: "Sapphire 2",
      className: "bg-indigo-100 text-indigo-800 border-indigo-200",
    };
  }
  return {
    label: zone || "Cư dân",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  };
}

export const Layout: React.FC<LayoutProps> = ({
  user,
  onUserChange,
  children,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [demoAccounts, setDemoAccounts] = useState<UserInfo[]>([]);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    apiFetch<UserInfo[]>("/api/auth/demo-accounts")
      .then((list) => setDemoAccounts(list.slice(0, 6)))
      .catch(() => {});
  }, []);

  const handleQuickSwitch = async (targetUserId: number) => {
    if (targetUserId === user.id || switching) return;
    setSwitching(true);
    try {
      const res = await apiFetch<{ access_token: string; user: UserInfo }>(
        "/api/auth/switch",
        {
          method: "POST",
          body: JSON.stringify({ user_id: targetUserId }),
        }
      );
      setStoredAuth(res.access_token, res.user);
      onUserChange(res.user);
      navigate("/chat");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSwitching(false);
    }
  };

  const navItems =
    user.role === "manager"
      ? [
          { to: "/chat", label: "Trợ lý AI (BQL)", icon: MessageSquare },
          { to: "/manager/dashboard", label: "Dashboard", icon: BarChart3 },
          { to: "/manager/bookings", label: "Lịch đặt toàn khu", icon: Calendar },
          { to: "/manager/tickets", label: "Quản lý phiếu", icon: Wrench },
          { to: "/manager/reports", label: "Báo cáo vận hành", icon: FileText },
        ]
      : [
          { to: "/chat", label: "Trợ lý AI Cư dân", icon: MessageSquare },
          { to: "/resident/amenities", label: "Tiện ích & Đặt lịch", icon: Building2 },
          { to: "/resident/bookings", label: "Lịch đặt của tôi", icon: Calendar },
          { to: "/resident/tickets", label: "Phiếu bảo trì", icon: Wrench },
        ];

  const zoneInfo = getZoneBadgeStyle(user.zone, user.role);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/80 text-slate-900">
      {/* Top Simulation Banner with Coastal Gradient & Role Switcher Pills */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-sky-950 text-slate-100 text-xs py-2 px-4 border-b border-indigo-800/60 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Demo
            </span>
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 hidden sm:inline" />
            <span className="text-slate-200 text-[11px] sm:text-xs">
              <strong className="text-white font-semibold">
                Vinhomes Ocean Park 1 Smart Urban Living
              </strong>{" "}
              <span className="hidden md:inline text-slate-300">
                — Hệ thống AI Agent đa tác vụ (Function Calling + BM25 RAG + Human-in-the-loop)
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-sky-200/90 font-medium hidden lg:inline">
              Chuyển nhanh tài khoản:
            </span>
            {/* Desktop Pill Selector */}
            <div className="hidden sm:flex items-center gap-1 bg-slate-900/90 p-0.5 rounded-full border border-indigo-800/80">
              {demoAccounts.map((acc) => {
                const isCurrent = acc.id === user.id;
                const shortLabel =
                  acc.role === "manager"
                    ? "BQL Vận hành"
                    : `${acc.apartment_code || "Cư dân"} (${acc.zone || ""})`;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={switching}
                    onClick={() => handleQuickSwitch(acc.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                      isCurrent
                        ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-semibold shadow-sm"
                        : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                    }`}
                    title={
                      acc.role === "manager"
                        ? `[Ban Quản Lý] ${acc.full_name}`
                        : `[Cư dân ${acc.apartment_code}] ${acc.full_name} — Phân khu ${acc.zone}`
                    }
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Compact Select Fallback for Mobile */}
            <div className="relative sm:hidden">
              <select
                value={user.id}
                disabled={switching}
                onChange={(e) => handleQuickSwitch(Number(e.target.value))}
                className="appearance-none bg-slate-900 text-white border border-indigo-700/80 rounded-lg pl-2.5 pr-7 py-1 text-[11px] font-medium cursor-pointer focus:outline-none focus:border-sky-400"
              >
                {demoAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.role === "manager"
                      ? `[BQL] ${acc.full_name}`
                      : `[${acc.apartment_code}] ${acc.full_name} (${acc.zone})`}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Glassmorphic Sticky Main Navigation Header */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Brand Emblem */}
          <Link to="/chat" className="flex items-center gap-3 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 via-indigo-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Waves className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight leading-tight">
                  Vinhomes Ocean Park 1
                </h1>
                <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-sky-50 text-sky-700 border border-sky-200/70">
                  Smart Hub
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {user.role === "manager"
                  ? "Trung tâm Điều hành & Quản trị Khu đô thị"
                  : "Cổng Dịch vụ Cư dân & Trợ lý AI Đa tác vụ"}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Pills */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/70">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                    active
                      ? "bg-white text-indigo-700 shadow-xs border border-slate-200/60"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      active ? "text-indigo-600" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User Profile Badge & Logout */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5 bg-slate-50/90 hover:bg-slate-100/80 border border-slate-200/80 rounded-xl px-3 py-1.5 transition">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                  user.role === "manager"
                    ? "bg-purple-600 text-white"
                    : "bg-gradient-to-br from-sky-500 to-indigo-600 text-white"
                }`}
              >
                {user.role === "manager" ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : (
                  <Home className="w-4 h-4" />
                )}
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 leading-tight">
                  <span className="truncate max-w-[130px]">{user.full_name}</span>
                  {user.role === "resident" && user.apartment_code && (
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-mono font-bold">
                      {user.apartment_code}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-semibold border ${zoneInfo.className}`}
                  >
                    {zoneInfo.label}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {user.role === "manager"
                      ? "Quản trị viên"
                      : user.building
                      ? `Tòa ${user.building}`
                      : "Cư dân"}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                clearStoredAuth();
                onUserChange(null);
                navigate("/login");
              }}
              title="Đăng xuất khỏi phiên làm việc"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200/70 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden lg:inline">Thoát</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Bar */}
        <div className="flex md:hidden overflow-x-auto border-t border-slate-100 px-3 py-2 gap-1.5 bg-white/95">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 bg-slate-100/80 hover:bg-slate-200/70"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
};
