import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, UserCheck, Building, ArrowRight } from "lucide-react";
import { UserInfo, apiFetch, setStoredAuth } from "../api/client";

interface LoginProps {
  onLoginSuccess: (u: UserInfo) => void;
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
      .then((list) => setAccounts(list.slice(0, 5)))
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left column: Quick Demo Accounts */}
        <div className="lg:col-span-7 p-6 sm:p-8 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-semibold mb-3">
            <Building className="w-3.5 h-3.5" />
            Bối cảnh mô phỏng: Vinhomes Ocean Park 1
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">
            Chọn nhanh tài khoản mô phỏng (UC-01)
          </h1>
          <p className="text-xs text-slate-600 mb-5">
            Bấm vào một tài khoản dưới đây để đăng nhập ngay với ngữ cảnh căn hộ, phân khu và quyền hạn tương ứng:
          </p>

          <div className="space-y-2.5">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                disabled={loading}
                onClick={() => handleQuickSelect(acc.id)}
                className="w-full text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-500 hover:shadow-md transition flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                      acc.role === "manager"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {acc.role === "manager" ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : (
                      <UserCheck className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span>{acc.full_name}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${
                          acc.role === "manager"
                            ? "bg-purple-100 text-purple-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {acc.role === "manager" ? "Ban Quản Lý" : acc.apartment_code}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {acc.role === "manager"
                        ? "Toàn quyền giám sát lịch, điều phối kỹ thuật viên & duyệt báo cáo"
                        : `Phân khu: ${acc.zone?.toUpperCase()} — Tòa: ${acc.building} (${acc.email})`}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition" />
              </button>
            ))}
          </div>
        </div>

        {/* Right column: Standard Email/Password Login */}
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center">
          <h2 className="text-lg font-bold text-slate-900 mb-1">
            Đăng nhập bằng tài khoản
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Mật khẩu mặc định cho tất cả tài khoản demo: <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono">demo123</code>
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleFormLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email đăng nhập
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 text-sm shadow transition cursor-pointer disabled:opacity-50"
            >
              {loading ? "Đang xác thực..." : "Đăng nhập hệ thống"}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-400 leading-relaxed">
            Hệ thống truyền <code>user_id</code>, <code>role</code>, <code>apartment_id</code> trực tiếp từ JWT phía Server vào phiên xử lý của Backend và AI Agent (FR-02).
          </div>
        </div>
      </div>
    </div>
  );
};

