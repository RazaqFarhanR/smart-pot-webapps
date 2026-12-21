import { request } from "@/lib/api"
import type { SensorKey } from "@/lib/format"

export type TelemetryRow = Record<SensorKey, number | null> & {
  id: number
  board_id: number | null
  label: string | null
  device_id: string
  architecture: string
  message_id: string | null
  observed_at: string
  received_at: string
  pump_status: number | null
}

export interface TelemetryPage {
  items: TelemetryRow[]
  total: number
  snapshot: number
  latest: { device_id: string; label: string | null; received_at: string }[]
}

export const telemetryApi = {
  getPage: (params: URLSearchParams, signal?: AbortSignal) =>
    request<TelemetryPage>(`/api/v1/telemetry?${params}`, { signal }),

  csvPath: (params: URLSearchParams) => `/api/v1/telemetry.csv?${params}`,
}
