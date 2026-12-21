export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "")
export const SESSION_ENDED = "smartpot:session-ended"

export class ApiError extends Error {
  status: number
  detail: string
  constructor(status: number, detail: string, readonly retryAfter = 0) {
    super(detail || "HTTP " + status)
    this.status = status
    this.detail = detail
  }
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(API_BASE_URL + path, { ...init, credentials: "include", cache: "no-store" })
  if (!response.ok) {
    if (response.status === 401 && path !== "/api/v1/auth/login" && !init?.signal?.aborted) {
      window.dispatchEvent(new Event(SESSION_ENDED))
    }
    let detail = ""
    try {
      const body = await response.json()
      detail = typeof body?.detail === "string" ? body.detail : ""
    } catch { detail = "" }
    throw new ApiError(response.status, detail, Number(response.headers.get("Retry-After")))
  }
  return response
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await send(path, init)
  if (response.status === 204) return undefined as T
  return response.json()
}

export async function download(path: string): Promise<void> {
  const response = await send(path)
  const disposition = response.headers.get("Content-Disposition") ?? ""
  const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1]
  if (!filename) throw new Error("Nama berkas tidak tersedia.")
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
