export interface UserInfo {
  id: number;
  full_name: string;
  email: string;
  role: "resident" | "manager";
  apartment_id?: number | null;
  apartment_code?: string | null;
  building?: string | null;
  zone?: string | null;
}

export interface PendingAction {
  action_id: string;
  action_type: "create_booking" | "cancel_booking" | "create_ticket" | string;
  title: string;
  summary: Record<string, any>;
  message: string;
}

export interface ChatResponse {
  thread_id: string;
  reply: string;
  pending_action?: PendingAction | null;
  tool_trace: Array<Record<string, any>>;
}

const API_BASE = "";

export function getStoredToken(): string | null {
  return localStorage.getItem("op1_access_token");
}

export function getStoredUser(): UserInfo | null {
  const raw = localStorage.getItem("op1_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredAuth(token: string, user: UserInfo) {
  localStorage.setItem("op1_access_token", token);
  localStorage.setItem("op1_user", JSON.stringify(user));
}

export function clearStoredAuth() {
  localStorage.removeItem("op1_access_token");
  localStorage.removeItem("op1_user");
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const resp = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  if (!resp.ok) {
    let errText = `HTTP ${resp.status}`;
    try {
      const errJson = await resp.json();
      if (typeof errJson.detail === "string") {
        errText = errJson.detail;
      } else if (errJson.detail?.message) {
        errText = errJson.detail.message;
      } else {
        errText = JSON.stringify(errJson);
      }
    } catch {
      // ignore
    }
    throw new Error(errText);
  }
  return resp.json();
}

