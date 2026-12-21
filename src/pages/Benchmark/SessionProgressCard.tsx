import type { BoardState } from "@/api/sessionApi"

interface SessionProgressCardProps {
  id: string
  state: BoardState
}

export function SessionProgressCard({ id, state }: SessionProgressCardProps) {
  const { counts } = state
  const percent = counts.planned ? Math.min(100, (100 * counts.received) / counts.planned) : 0
  const statusText = state.done ? "Selesai" : state.ready ? "Siap" : "Menunggu"

  return (
    <div className="space-y-2 rounded-lg border p-4">
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <strong>{id}</strong>
        <span className="text-muted-foreground">{statusText}</span>
      </div>
      <div
        role="progressbar"
        aria-label={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-emerald-600"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {counts.received} / {counts.planned ?? "—"} diterima · {counts.ok} berhasil ·{" "}
        {counts.failed} gagal · {counts.missing ?? "—"} belum diterima
      </p>
    </div>
  )
}
