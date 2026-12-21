import { request } from "@/lib/api"

export interface LoginPayload {
  username: FormDataEntryValue | null
  password: FormDataEntryValue | null
}

export const authApi = {
  me: (signal?: AbortSignal) =>
    request("/api/v1/auth/me", { signal }),

  login: (payload: LoginPayload) =>
    request("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<void>("/api/v1/auth/logout", { method: "POST" }),
}
