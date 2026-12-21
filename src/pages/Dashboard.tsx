import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import { ArrowRight, Clock3, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/PageLoader";
import {
  deviceApi,
  type Architecture,
  type Device,
  type DeviceReading,
} from "@/api/deviceApi";
import { formatNumber, formatTime, SENSOR_KEYS, SENSORS } from "@/lib/format";
import type { ViewContext } from "@/App";

type Board = {
  device?: Device;
  reading?: DeviceReading;
  estimationPct?: number | null;
  intervalMinutes?: number | null;
  label?: string | null;
  boardId?: number | null;
  error?: boolean;
};

export const DEVICES: {
  architecture: Architecture;
  deviceId: string;
  label: string;
}[] = [
  { architecture: "edge", deviceId: "SMARTPOT-EDGE-01", label: "Edge" },
  { architecture: "cloud", deviceId: "SMARTPOT-CLOUD-01", label: "Cloud" },
];

const POLL_MS = 60_000;
const DEFAULT_INTERVAL_MINUTES = 30;
const TOLERANCE_MINUTES = 2;
const fields = SENSOR_KEYS.map((key) => [key, ...SENSORS[key]] as const);

function BoardCard({
  slot,
  board,
  loading,
  failed,
  now,
  open,
}: {
  slot: (typeof DEVICES)[number];
  board?: Board;
  loading: boolean;
  failed: boolean;
  now: number;
  open: () => void;
}) {
  const received = board?.device?.last_received_at;
  const age = received ? now - Date.parse(received) : null;
  const state =
    failed || board?.error
      ? "Koneksi API gagal"
      : loading && !board
        ? "Memuat data"
        : age === null
          ? "Belum ada data"
          : !Number.isFinite(age) ||
              age >
                ((board?.intervalMinutes ?? DEFAULT_INTERVAL_MINUTES) +
                  TOLERANCE_MINUTES) *
                  60_000
            ? "Terlambat"
            : "Tepat waktu";
  const tone =
    state === "Tepat waktu"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : state === "Terlambat" || failed
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-border bg-muted text-muted-foreground";

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p
            className={
              slot.architecture === "edge"
                ? "text-xs font-bold uppercase tracking-widest text-emerald-700"
                : "text-xs font-bold uppercase tracking-widest text-blue-700"
            }
          >
            {slot.label}
          </p>
          <h2 className="mt-1 text-lg font-semibold">
            {board?.label ?? board?.device?.label ?? `ESP32-S3 ${slot.label}`}
          </h2>
          <p className="mt-0.5 break-all font-mono text-xs text-muted-foreground">
            {board?.device?.device_id ?? slot.deviceId}
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}
        >
          {state}
        </span>
      </div>
      {(failed || board?.error) && (
        <p
          role="alert"
          className="mt-4 flex items-center gap-2 text-xs text-amber-800"
        >
          <WifiOff size={14} />
          Data terbaru gagal dimuat. Coba muat ulang.
        </p>
      )}
      <dl className="mt-6 divide-y border-y">
        {fields.map(([field, label, unit]) => (
          <div
            key={field}
            className="flex items-center justify-between gap-3 py-3 text-sm"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="shrink-0 text-right font-mono font-semibold tabular-nums">
              {formatNumber(board?.reading?.[field])}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                {unit}
              </span>
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 py-3 text-sm">
          <dt className="text-muted-foreground">Estimasi</dt>
          <dd className="font-mono font-semibold">
            {formatNumber(board?.estimationPct)}{" "}
            <span className="text-xs font-normal text-muted-foreground">%</span>
          </dd>
        </div>
      </dl>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Clock3 size={14} />
        Terakhir diterima {formatTime(received, true)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Waktu baca {formatTime(board?.reading?.observed_at, true)}
      </p>
      <div className="mt-auto pt-6">
        <Button
          variant="outline"
          className="w-full cursor-pointer"
          onClick={open}
        >
          Buka Device Monitor <ArrowRight />
        </Button>
      </div>
    </article>
  );
}

async function fetchBoard(
  slot: (typeof DEVICES)[number],
  devices: Device[],
  signal: AbortSignal,
): Promise<Board> {
  const device = devices.find(
    (item) =>
      item.device_id === slot.deviceId &&
      item.architecture === slot.architecture,
  );
  if (!device) return { error: true };

  try {
    const diagnostic = await deviceApi.getDiagnostics(device.board_id, signal);
    return {
      device,
      label: diagnostic.label,
      boardId: diagnostic.board_id,
      reading: diagnostic.reading ?? undefined,
      estimationPct:
        diagnostic.reading?.estimation_pct ??
        diagnostic.last_inference?.estimation_pct ??
        null,
      intervalMinutes:
        diagnostic.interval_minutes && diagnostic.interval_minutes > 0
          ? diagnostic.interval_minutes
          : undefined,
    };
  } catch {
    return { device, error: true };
  }
}

async function fetchBoards(
  signal: AbortSignal,
): Promise<Record<Architecture, Board>> {
  const devices = await deviceApi.getAll(signal);
  const [edge, cloud] = await Promise.all(
    DEVICES.map((slot) => fetchBoard(slot, devices, signal)),
  );
  return { edge, cloud };
}

export function Dashboard() {
  const { refreshKey } = useOutletContext<ViewContext>();
  const navigate = useNavigate();
  const [boards, setBoards] = useState<Record<Architecture, Board>>({
    edge: {},
    cloud: {},
  });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;

    const update = async () => {
      if (controller) return;
      controller = new AbortController();
      const { signal } = controller;

      try {
        const next = await fetchBoards(signal);
        if (!active) return;
        setBoards((previous) => ({
          edge: next.edge.error ? { ...previous.edge, error: true } : next.edge,
          cloud: next.cloud.error
            ? { ...previous.cloud, error: true }
            : next.cloud,
        }));
        setFailed(false);
      } catch {
        if (active && !signal.aborted) setFailed(true);
      } finally {
        if (active) {
          setLoading(false);
          setNow(Date.now());
        }
        controller = null;
      }
    };

    void update();
    const timer = window.setInterval(update, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
      controller?.abort();
    };
  }, [refreshKey]);

  const hasData = Boolean(
    boards.edge.device ||
    boards.cloud.device ||
    boards.edge.error ||
    boards.cloud.error,
  );

  if (loading && !hasData && !failed)
    return <PageLoader label="Memuat data perangkat…" />;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {DEVICES.map((slot) => (
        <BoardCard
          key={slot.architecture}
          slot={slot}
          board={boards[slot.architecture]}
          loading={loading}
          failed={failed}
          now={now}
          open={() => navigate(`/devices?board=${slot.architecture}`)}
        />
      ))}
    </div>
  );
}
