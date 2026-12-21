import { Cloud, Cpu, Minus, Network as NetworkIcon, Play, Plus } from "lucide-react"
import type { NetworkType, TestType } from "@/api/sessionApi"
import { Button } from "@/components/ui/button"

interface SessionConfigCardProps {
  testType: TestType
  deviceIds: string[]
  selectedDevices: string[]
  network: NetworkType
  attempts: number
  busy: boolean
  hasActiveSession: boolean
  onToggleDevice: (deviceId: string, checked: boolean) => void
  onNetworkChange: (network: NetworkType) => void
  onAttemptsChange: (attempts: number) => void
  onStart: () => void
}

export function SessionConfigCard({
  testType,
  deviceIds,
  selectedDevices,
  network,
  attempts,
  busy,
  hasActiveSession,
  onToggleDevice,
  onNetworkChange,
  onAttemptsChange,
  onStart,
}: SessionConfigCardProps) {
  const isInvalidAttempts =
    testType === "quick_snapshot" &&
    (!Number.isInteger(attempts) || attempts < 1 || attempts > 1000)
  const canStart = !busy && selectedDevices.length > 0 && !hasActiveSession && !isInvalidAttempts

  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <header className="border-b px-5 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Konfigurasi sesi</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {testType === "replay"
                ? "Gunakan perangkat Edge atau Cloud dengan firmware terintegrasi yang terhubung ke MQTT. Operasi rutin berhenti sementara, relay tetap mati, dan papan kembali otomatis sesudah sesi."
                : "Gunakan perangkat Edge atau Cloud dengan firmware operasional yang terhubung ke MQTT. Sesi berjalan tanpa kabel USB."}
            </p>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {selectedDevices.length} perangkat dipilih
          </span>
        </div>
      </header>

      <div className="space-y-6 p-5 sm:p-6">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Perangkat</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {deviceIds.map((id, index) => {
              const checked = selectedDevices.includes(id)
              const Icon = index === 0 ? Cpu : Cloud
              const accentClass = checked
                ? index === 0
                  ? "border-emerald-500/60 bg-emerald-500/5"
                  : "border-blue-500/60 bg-blue-500/5"
                : "bg-background hover:bg-muted/50"
              const iconClass =
                index === 0
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-blue-500/10 text-blue-700 dark:text-blue-300"

              return (
                <label
                  key={id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring ${accentClass}`}
                >
                  <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${iconClass}`}>
                    <Icon size={21} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{index === 0 ? "Edge" : "Cloud"}</span>
                    <span className="block break-all font-mono text-xs text-muted-foreground">{id}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    className="size-4 shrink-0 accent-emerald-700"
                    onChange={(event) => onToggleDevice(id, event.target.checked)}
                  />
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="grid gap-5 border-t pt-5 sm:grid-cols-2">
          <fieldset>
            <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <NetworkIcon size={16} /> Jaringan
            </legend>
            <div className="inline-flex rounded-lg border bg-muted p-1">
              {(["lan", "internet"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={network === option}
                  className="cursor-pointer rounded-md px-5 py-1.5 text-sm font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"
                  onClick={() => onNetworkChange(option)}
                >
                  {option === "lan" ? "LAN" : "Internet"}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Dicatat sebagai kondisi jaringan sesi.</p>
          </fieldset>

          {testType === "quick_snapshot" && (
            <div>
              <label htmlFor="attempts" className="mb-2 block text-sm font-semibold">
                Jumlah percobaan
              </label>
              <div className="inline-flex items-center rounded-lg border bg-background">
                <button
                  type="button"
                  aria-label="Kurangi percobaan"
                  disabled={attempts <= 1}
                  className="cursor-pointer p-2.5 disabled:opacity-40"
                  onClick={() => onAttemptsChange(Math.max(1, attempts - 1))}
                >
                  <Minus size={15} />
                </button>
                <input
                  id="attempts"
                  type="number"
                  min={1}
                  max={1000}
                  value={attempts || ""}
                  className="w-16 border-x bg-transparent px-2 py-2 text-center font-mono text-sm"
                  onChange={(event) => onAttemptsChange(Number(event.target.value))}
                />
                <button
                  type="button"
                  aria-label="Tambah percobaan"
                  disabled={attempts >= 1000}
                  className="cursor-pointer p-2.5 disabled:opacity-40"
                  onClick={() => onAttemptsChange(Math.min(1000, attempts + 1))}
                >
                  <Plus size={15} />
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Jumlah percobaan untuk setiap perangkat.</p>
            </div>
          )}
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/30 px-5 py-4 sm:px-6">
        <p className="text-sm text-muted-foreground">
          {testType === "replay" ? "Replay" : "Quick Snapshot"} ·{" "}
          {network === "lan" ? "LAN" : "Internet"} · {selectedDevices.length} perangkat
        </p>
        <Button disabled={!canStart} onClick={onStart}>
          <Play size={16} /> Mulai sesi
        </Button>
      </footer>
    </section>
  )
}
