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
  Users,
  Sparkles,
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

export const Layout: React.FC<LayoutProps> = ({
  user,
  onUserChange,
  children,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [demoAccounts, setDemoAccounts] = useState<UserInfo[]>([]);

  useEffect(() => {
    apiFetch<UserInfo[]>("/api/auth/demo-accounts")
      .then((list) => setDemoAccounts(list.slice(0, 5)))
      .catch(() => {});
  }, []);

  const handleQuickSwitch = async (targetUserId: number) => {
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
          { to: "/chat", label: "Trò chuyện AI Agent", icon: MessageSquare },
          { to: "/resident/amenities", label: "Tiện ích & Lịch trống", icon: Building2 },
          { to: "/resident/bookings", label: "Lịch đặt của tôi", icon: Calendar },
          { to: "/resident/tickets", label: "Phiếu bảo trì của tôi", icon: Wrench },
        ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Simulation Disclaimer Banner */}
      <div className="bg-indigo-950 text-indigo-100 text-xs py-1.5 px-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>
            <strong>Bối cảnh mô phỏng: Vinhomes Ocean Park 1</strong> — Dữ liệu cư dân, căn hộ, lịch đặt và quy tắc phục vụ nghiên cứu học thuật Project 1.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-indigo-300 hidden sm:inline">Chuyển nhanh vai trò demo:</span>
          <select
            value={user.id}
            onChange={(e) => handleQuickSwitch(Number(e.target.value))}
            className="bg-indigo-900 text-white border border-indigo-700 rounded px-2 py-0.5 text-xs cursor-pointer"
          >
            {demoAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.role === "manager"
                  ? `[BQL] ${acc.full_name}`
                  : `[Cư dân ${acc.apartment_code}] ${acc.full_name} (${acc.zone})`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Navigation Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold shadow-sm">
              OP1
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                Ocean Park 1 Smart Service
              </h1>
              <p className="text-xs text-slate-500">
                Hybrid AI Agent (LangGraph + Function Calling + RAG)
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-800 flex items-center justify-end gap-1.5">
                <span>{user.full_name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                    user.role === "manager"
                      ? "bg-purple-100 text-purple-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {user.role === "manager" ? "Ban Quản Lý" : user.apartment_code}
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                {user.role === "manager"
                  ? "Quản trị vận hành toàn khu"
                  : `Phân khu: ${user.zone?.toUpperCase()} (${user.building})`}
              </div>
            </div>
            <button
              onClick={() => {
                clearStoredAuth();
                onUserChange(null);
                navigate("/login");
              }}
              title="Đăng xuất"
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nav Bar */}
        <div className="flex md:hidden overflow-x-auto border-t border-slate-100 px-2 py-1.5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">{children}</main>
    </div>
  );
};

