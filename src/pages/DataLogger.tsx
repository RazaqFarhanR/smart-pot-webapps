import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import type { ViewContext } from "@/App";
import { deviceApi, type Device } from "@/api/deviceApi";
import { telemetryApi, type TelemetryPage } from "@/api/telemetryApi";
import { formatNumber, formatTime, SENSOR_KEYS, SENSORS } from "@/lib/format";
import { DownloadButton } from "@/components/DownloadButton";
import { Pagination } from "@/components/Pagination";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/PageLoader";

type Filters = { board: string; start: string; end: string };

const INITIAL_FILTERS: Filters = { board: "", start: "", end: "" };
const PAGE_SIZE = 50;

function buildQuery(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.board) params.set("board_id", filters.board);
  if (filters.start) params.set("start", new Date(filters.start).toISOString());
  if (filters.end) params.set("end", new Date(filters.end).toISOString());
  return params;
}

export function DataLogger() {
  const { refreshKey } = useOutletContext<ViewContext>();
  const [boards, setBoards] = useState<Device[]>([]);
  const [draft, setDraft] = useState(INITIAL_FILTERS);
  const [filter, setFilter] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [snapshot, setSnapshot] = useState<number | undefined>();
  const [result, setResult] = useState<TelemetryPage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSnapshot(undefined);
    setPage(1);
  }, [refreshKey]);
  
  useEffect(() => {
    const controller = new AbortController();
    deviceApi
      .getAll(controller.signal)
      .then(setBoards)
      .catch(() => {});
    return () => controller.abort();
  }, [refreshKey]);
  
  useEffect(() => {
    const controller = new AbortController();
    const params = buildQuery(filter);
    params.set("page", String(page));
    params.set("size", String(PAGE_SIZE));
    if (snapshot !== undefined) params.set("snapshot", String(snapshot));
    setLoading(true);
    setError("");
    telemetryApi
      .getPage(params, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult(data);
        if (snapshot === undefined) setSnapshot(data.snapshot);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Riwayat gagal dimuat. Coba muat ulang.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filter, page, snapshot, refreshKey]);
  
  function apply(next: Filters) {
    if (next.start && next.end && next.start > next.end) {
      setError("Periksa rentang waktu.");
      return;
    }
    setResult(null);
    setSnapshot(undefined);
    setPage(1);
    setFilter({ ...next });
  }
  
  const exportQuery = buildQuery(filter);
  
  if (snapshot !== undefined) exportQuery.set("snapshot", String(snapshot));
  
  return (
    <div className="space-y-5">
      <form
        className="space-y-4 rounded-xl border bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          apply(draft);
        }}
      >
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label>
            Filter perangkat
            <select
              className="mt-1 block rounded-md border bg-background p-2"
              value={draft.board}
              onChange={(e) => {
                const board = e.target.value;
                setDraft((old) => ({ ...old, board }));
                apply({ ...filter, board });
              }}
            >
              <option value="">Semua perangkat</option>
              {boards.map((board) => (
                <option key={board.board_id} value={board.board_id}>
                  {board.label} · {board.device_id}
                </option>
              ))}
            </select>
          </label>
          {(["start", "end"] as const).map((field) => (
            <label key={field}>
              {field === "start" ? "Waktu mulai" : "Waktu selesai"}
              <input
                type="datetime-local"
                step="1"
                className="mt-1 block rounded-md border bg-background p-2"
                value={draft[field]}
                onChange={(e) =>
                  setDraft({ ...draft, [field]: e.target.value })
                }
              />
            </label>
          ))}
          <Button type="submit">Terapkan</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDraft(INITIAL_FILTERS);
              apply(INITIAL_FILTERS);
            }}
          >
            Reset
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Pilihan perangkat langsung memperbarui tabel dan CSV. Tekan Terapkan
          untuk perubahan waktu.
        </p>
      </form>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total data</p>
          <p className="mt-1 font-mono text-xl font-semibold">
            {result?.total ?? "—"}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Terakhir diterima</p>
          <p className="mt-1 text-sm">
            {result?.latest.map((item) => (
              <span key={item.device_id} className="block">
                {item.label ?? item.device_id} · {formatTime(item.received_at)}
              </span>
            )) || "—"}
          </p>
        </div>
      </div>
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Data telemetri</h2>
          {snapshot !== undefined && (
            <DownloadButton path={telemetryApi.csvPath(exportQuery)}>
              Unduh CSV
            </DownloadButton>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="p-2">Perangkat</th>
                <th className="p-2">Waktu baca</th>
                <th className="p-2">Diterima</th>
                {SENSOR_KEYS.map((key) => (
                  <th key={key} className="p-2">
                    {SENSORS[key][0]} ({SENSORS[key][1]})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result?.items.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="p-2">{row.label ?? row.device_id}</td>
                  <td className="whitespace-nowrap p-2">
                    {formatTime(row.observed_at)}
                  </td>
                  <td className="whitespace-nowrap p-2">
                    {formatTime(row.received_at)}
                  </td>
                  {SENSOR_KEYS.map((key) => (
                    <td key={key} className="p-2 text-right font-mono">
                      {formatNumber(row[key], 3)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && result?.total === 0 && (
          <p className="text-sm text-muted-foreground">Belum ada data.</p>
        )}
        {loading && !result && <PageLoader label="Memuat data…" />}
        <Pagination
          page={page}
          totalPages={Math.max(1, Math.ceil((result?.total ?? 0) / PAGE_SIZE))}
          disabled={loading}
          onChange={setPage}
        />
      </section>
    </div>
  );
}
