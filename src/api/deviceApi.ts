import { request } from "@/lib/api"

export type Architecture = "edge" | "cloud"

export interface Device {
  device_id: string
  architecture: Architecture
  last_received_at: string | null
  board_id: number
  label?: string
}

export interface DeviceReading {
  estimation_pct?: number | null
  observed_at: string
  received_at: string
  soil_pct: number | null
  temp_c: number | null
  humidity_pct: number | null
  light_lux: number | null
}

export interface DeviceEvent {
  received_at: string | null
  kind: string
  status: string
  reason: string | null
  event_at?: string | null
  time_source?: string | null
  estimation_pct: number | null
  inference_us: number | null
  model_id: string | null
  response_us: number | null
  run_id: string | null
}

export interface DeviceDiagnostic {
  last_inference: DeviceEvent | null
  device_id: string
  board_id: number | null
  label: string | null
  reading: DeviceReading | null
  wifi_rssi: number | null
  free_heap_bytes: number | null
  sd_card_ok: boolean | null
  interval_minutes: number | null
  diagnostic_received_at: string | null
  firmware_version: string | null
}

export const deviceApi = {
  getAll: (signal?: AbortSignal) =>
    request<Device[]>("/api/v1/devices", { signal }),

  getDiagnostics: (boardId: number, signal?: AbortSignal) =>
    request<DeviceDiagnostic>(`/api/v1/devices/${boardId}/diagnostics`, { signal }),

  getEvents: (boardId: number, limit = 20, signal?: AbortSignal) =>
    request<DeviceEvent[]>(`/api/v1/devices/${boardId}/events?limit=${limit}`, { signal }),
}
