import { request } from "@/lib/api"

export type TestType = "replay" | "quick_snapshot"
export type NetworkType = "lan" | "internet"

export interface SessionSummary {
  run_id: string
  test_type: TestType
  status: string
  created_at: string
  network_type?: NetworkType | null
}

export interface SessionCounts {
  planned: number | null
  received: number
  ok: number
  failed: number
  missing: number | null
}

export interface BoardState {
  ready: boolean
  done: boolean
  expected?: number
  counts: SessionCounts
}

export interface SessionResult {
  device_id: string
  architecture: "edge" | "cloud"
  ordinal: number
  attempt_no: number
  sample_id?: number
  status: string
  reason?: string | null
  estimation_pct?: number | null
  inference_us?: number | null
  server_inference_us?: number | null
  response_us?: number | null
}

export interface Session extends SessionSummary {
  reason?: string | null
  devices: Record<string, BoardState>
  results: SessionResult[]
}

export interface StartSessionPayload {
  test_type: TestType
  devices: string[]
  network_type: NetworkType
  attempts?: number
}

const SESSIONS_API = "/api/v1/sessions"

export const sessionApi = {
  getAll: (signal?: AbortSignal) =>
    request<SessionSummary[]>(SESSIONS_API, { signal }),

  getById: (runId: string, signal?: AbortSignal) =>
    request<Session>(`${SESSIONS_API}/${encodeURIComponent(runId)}`, { signal }),

  start: (payload: StartSessionPayload) =>
    request<{ run_id: string }>(SESSIONS_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  stop: (runId: string) =>
    request(`${SESSIONS_API}/${encodeURIComponent(runId)}/stop`, { method: "POST" }),

  exportPath: (runId: string, format: string) =>
    `${SESSIONS_API}/${encodeURIComponent(runId)}/export/${format}`,
}
