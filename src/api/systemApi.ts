import { request } from "@/lib/api"

export const systemApi = {
  health: (signal?: AbortSignal) =>
    request<{ status: string }>("/health", { signal }),

  ready: (signal?: AbortSignal) =>
    request<{ mqtt: string }>("/ready", { signal }),
}
