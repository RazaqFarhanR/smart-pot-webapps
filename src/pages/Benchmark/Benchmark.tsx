import { useEffect, useState } from "react"
import { useOutletContext, useSearchParams } from "react-router"
import type { ViewContext } from "@/App"
import {
  sessionApi,
  type NetworkType,
  type Session,
  type SessionSummary,
  type TestType,
} from "@/api/sessionApi"
import { ApiError } from "@/lib/api"
import { formatNumber, formatTime } from "@/lib/format"
import { DownloadButton } from "@/components/DownloadButton"
import { PageLoader } from "@/components/PageLoader"
import { Pagination } from "@/components/Pagination"
import { Button } from "@/components/ui/button"
import { SessionConfigCard } from "./SessionConfigCard"
import { SessionProgressCard } from "./SessionProgressCard"

const PAGE_SIZE = 50
const ACTIVE_STATUSES = new Set(["preparing", "running"])

const STATUS_LABELS: Record<string, string> = {
  preparing: "Menyiapkan",
  running: "Berjalan",
  completed: "Selesai",
  stopped: "Dihentikan",
  failed: "Gagal",
  ok: "Berhasil",
}

const EXPORT_LABELS: Record<string, string> = {
  replay_data: "CSV Data",
  quick_snapshot_data: "CSV Data",
  benchmark_performance: "CSV Performa",
  manifest: "Manifest JSON",
}

const formatStatus = (value: string) => STATUS_LABELS[value] ?? value
const getDeviceId = (arch: string) => (arch === "edge" ? "SMARTPOT-EDGE-01" : "SMARTPOT-CLOUD-01")

type SessionSnapshot =
  | { status: "missing"; sessions: SessionSummary[] }
  | { status: "mismatch"; sessions: SessionSummary[] }
  | { status: "ok"; sessions: SessionSummary[]; detail: Session | null; hasActive: boolean }

async function fetchSessionSnapshot(
  testType: TestType,
  runId: string,
  signal: AbortSignal,
): Promise<SessionSnapshot> {
  const list = await sessionApi.getAll(signal)
  const sessions = list.filter((session) => session.test_type === testType)
  let hasActive = sessions.some((session) => ACTIVE_STATUSES.has(session.status))

  if (!runId) return { status: "ok", sessions, detail: null, hasActive }
  if (!list.some((session) => session.run_id === runId)) return { status: "missing", sessions }

  const detail = await sessionApi.getById(runId, signal)
  if (detail.test_type !== testType) return { status: "mismatch", sessions }
  hasActive = hasActive || ACTIVE_STATUSES.has(detail.status)
  return { status: "ok", sessions, detail, hasActive }
}

export function SessionPage({ testType, refreshKey }: { testType: TestType; refreshKey: number }) {
  const [params, setParams] = useSearchParams()
  const runId = params.get("run") || ""
  const deviceIds = ["edge", "cloud"].map(getDeviceId)

  const [selectedDevices, setSelectedDevices] = useState<string[]>(deviceIds)
  const [attempts, setAttempts] = useState(10)
  const [network, setNetwork] = useState<NetworkType>("lan")
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [detail, setDetail] = useState<Session | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [page, setPage] = useState(1)

  function selectSession(id: string) {
    const next = new URLSearchParams(params)
    if (id) next.set("run", id)
    else next.delete("run")
    setDetail(null)
    setPage(1)
    setError("")
    setParams(next)
  }

  function handleToggleDevice(deviceId: string, checked: boolean) {
    setSelectedDevices((prev) =>
      checked ? [...prev, deviceId] : prev.filter((item) => item !== deviceId),
    )
  }

  useEffect(() => {
    const controller = new AbortController()
    let pending = false
    let timer: number | undefined

    const schedule = (hasActive: boolean) => {
      window.clearTimeout(timer)
      if (!hasActive || document.visibilityState !== "visible" || controller.signal.aborted) return
      timer = window.setTimeout(() => void refresh(), 3000)
    }

    const refresh = async () => {
      if (pending) return
      pending = true
      let hasActive = false
      try {
        const snapshot = await fetchSessionSnapshot(testType, runId, controller.signal)
        if (controller.signal.aborted) return
        setSessions(snapshot.sessions)

        if (snapshot.status === "missing") {
          const next = new URLSearchParams(params)
          next.delete("run")
          setDetail(null)
          setPage(1)
          setError("")
          setParams(next, { replace: true })
          return
        }
        if (snapshot.status === "mismatch") {
          setError("Jenis sesi tidak sesuai tab.")
          setDetail(null)
          return
        }

        if (runId) setDetail(snapshot.detail)
        hasActive = snapshot.hasActive
        setError("")
      } catch {
        if (!controller.signal.aborted) {
          setError("Sesi gagal dimuat. Periksa koneksi API atau ID sesi.")
        }
      } finally {
        pending = false
        schedule(hasActive)
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh()
      else window.clearTimeout(timer)
    }

    document.addEventListener("visibilitychange", onVisibility)
    void refresh()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [runId, testType, refreshKey])

  async function handleStart() {
    setBusy(true)
    setError("")
    try {
      const result = await sessionApi.start({
        test_type: testType,
        devices: selectedDevices,
        network_type: network,
        ...(testType === "quick_snapshot" ? { attempts } : {}),
      })
      selectSession(result.run_id)
    } catch (err) {
      if (err instanceof ApiError && (err.status === 409 || err.status === 503)) {
        setError(err.detail || (err.status === 409 ? "Sesi lain masih aktif." : "MQTT belum siap."))
      } else {
        setError("Sesi gagal dimulai. Periksa koneksi dan konfigurasi perangkat.")
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleStop() {
    setBusy(true)
    try {
      await sessionApi.stop(runId)
      setDetail(await sessionApi.getById(runId))
      setError("")
    } catch {
      setError("Sesi gagal dihentikan. Periksa status sebelum mencoba lagi.")
    } finally {
      setBusy(false)
    }
  }

  const current = detail?.run_id === runId && detail.test_type === testType ? detail : null
  const isActive = Boolean(current && ACTIVE_STATUSES.has(current.status))
  const pageCount = Math.max(1, Math.ceil((current?.results.length ?? 0) / PAGE_SIZE))
  const visiblePage = Math.min(page, pageCount)
  const formats =
    testType === "replay"
      ? ["replay_data", "benchmark_performance", "manifest"]
      : ["quick_snapshot_data", "benchmark_performance", "manifest"]

  return (
    <div className="space-y-5">
      <SessionConfigCard
        testType={testType}
        deviceIds={deviceIds}
        selectedDevices={selectedDevices}
        network={network}
        attempts={attempts}
        busy={busy}
        hasActiveSession={isActive}
        onToggleDevice={handleToggleDevice}
        onNetworkChange={setNetwork}
        onAttemptsChange={setAttempts}
        onStart={handleStart}
      />

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Riwayat sesi</h2>
        <select
          aria-label="Pilih sesi"
          className="max-w-full rounded border bg-background p-2 text-sm"
          value={runId}
          onChange={(event) => selectSession(event.target.value)}
        >
          <option value="">Pilih sesi</option>
          {sessions.map((session) => (
            <option key={session.run_id} value={session.run_id}>
              {session.run_id} · {session.network_type ?? "Jaringan tidak tercatat"} ·{" "}
              {formatStatus(session.status)} · {formatTime(session.created_at)}
            </option>
          ))}
          {runId && !sessions.some((session) => session.run_id === runId) && (
            <option value={runId}>{runId}</option>
          )}
        </select>
        {!sessions.length && (
          <p className="text-sm text-muted-foreground">Belum ada sesi untuk mode ini.</p>
        )}
      </section>

      {runId && !current && !error && <PageLoader label="Memuat detail sesi…" />}

      {current && (
        <section className="space-y-4 rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Detail sesi</h2>
              <p className="font-mono text-sm">{current.run_id}</p>
            </div>
            {isActive && (
              <Button variant="destructive" disabled={busy} onClick={handleStop}>
                Hentikan sesi
              </Button>
            )}
          </div>

          <p className="text-sm">
            Status: <strong>{formatStatus(current.status)}</strong> ·{" "}
            {current.network_type ?? "Jaringan tidak tercatat"} · {formatTime(current.created_at)}
          </p>
          {current.reason && <p className="text-sm text-amber-700">Keterangan: {current.reason}</p>}
          {current.status !== "completed" && (
            <p className="text-sm text-muted-foreground">
              Hasil sesi belum lengkap atau sesi telah dihentikan.
            </p>
          )}

          <div className="grid gap-3 lg:grid-cols-2">
            {Object.entries(current.devices).map(([id, state]) => (
              <SessionProgressCard key={id} id={id} state={state} />
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            {formats.map((format) => (
              <DownloadButton key={format} path={sessionApi.exportPath(current.run_id, format)}>
                {EXPORT_LABELS[format]}
              </DownloadButton>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {[
                    "Arsitektur",
                    "Percobaan",
                    "Status",
                    "Estimasi (%)",
                    "Inferensi (µs)",
                    "Server (µs)",
                    "Respons (µs)",
                    "Keterangan",
                  ].map((header) => (
                    <th key={header} className="whitespace-nowrap p-2">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {current.results
                  .slice((visiblePage - 1) * PAGE_SIZE, visiblePage * PAGE_SIZE)
                  .map((result) => (
                    <tr key={result.device_id + result.ordinal} className="border-t">
                      <td className="p-2">{result.architecture}</td>
                      <td className="p-2">{result.attempt_no}</td>
                      <td className="p-2">{formatStatus(result.status)}</td>
                      <td className="p-2">{formatNumber(result.estimation_pct)}</td>
                      <td className="p-2">{formatNumber(result.inference_us)}</td>
                      <td className="p-2">{formatNumber(result.server_inference_us)}</td>
                      <td className="p-2">{formatNumber(result.response_us)}</td>
                      <td className="p-2">{result.reason ?? "—"}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {!current.results.length && (
            <p className="text-sm text-muted-foreground">Belum ada hasil.</p>
          )}
          <Pagination page={visiblePage} totalPages={pageCount} onChange={setPage} />
        </section>
      )}
    </div>
  )
}

export function Benchmark() {
  const [params] = useSearchParams()
  const { refreshKey } = useOutletContext<ViewContext>()
  const mode: TestType = params.get("mode") === "replay" ? "replay" : "quick_snapshot"
  return <SessionPage key={mode} testType={mode} refreshKey={refreshKey} />
}
