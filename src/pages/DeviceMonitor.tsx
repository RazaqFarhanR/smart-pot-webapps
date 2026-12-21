import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";
import type { ViewContext } from "@/App";
import { DEVICES } from "./Dashboard";
import {
  deviceApi,
  type DeviceDiagnostic,
  type DeviceEvent,
} from "@/api/deviceApi";
import { PageLoader } from "@/components/PageLoader";
import { formatNumber, formatTime, SENSORS } from "@/lib/format";

const formatDiagTime = (value: string | null | undefined) =>
  formatTime(value, true);

const formatWithUnit = (num: number | null | undefined, unit: string) =>
  num == null ? "—" : formatNumber(num) + " " + unit;

function Panel({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <dl className="divide-y">
        {rows.map(([label, result]) => (
          <div key={label} className="flex justify-between gap-4 py-2 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">{result}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

type DeviceSnapshot = {
  id: string;
  diagnostic: DeviceDiagnostic;
  events: DeviceEvent[];
  received: string | null;
};

async function fetchDeviceSnapshot(
  slot: (typeof DEVICES)[number],
  signal: AbortSignal,
): Promise<DeviceSnapshot> {
  const devices = await deviceApi.getAll(signal);
  const board = devices.find(
    (item) =>
      item.device_id === slot.deviceId &&
      item.architecture === slot.architecture,
  );
  if (!board) throw new Error("Perangkat tidak terdaftar");

  const [diagnostic, events] = await Promise.all([
    deviceApi.getDiagnostics(board.board_id, signal),
    deviceApi.getEvents(board.board_id, 20, signal),
  ]);
  return {
    id: slot.deviceId,
    diagnostic,
    events,
    received: board.last_received_at,
  };
}

export function DeviceMonitor() {
  const [params] = useSearchParams();
  const { refreshKey } = useOutletContext<ViewContext>();

  const slot =
    DEVICES.find((item) => item.architecture === params.get("board")) ??
    DEVICES[0];

  const [data, setData] = useState<DeviceSnapshot | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;

    const load = async () => {
      if (controller) return;
      controller = new AbortController();

      try {
        const snapshot = await fetchDeviceSnapshot(slot, controller.signal);
        if (!active) return;
        setData(snapshot);
        setError(false);
      } catch {
        if (active) setError(true);
      } finally {
        controller = null;
      }
    };

    setError(false);
    void load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
      controller?.abort();
    };
  }, [slot.deviceId, refreshKey]);
  
  const current = data?.id === slot.deviceId ? data : null;
  const diagnostic = current?.diagnostic;
  const reading = diagnostic?.reading;
  const inference = diagnostic?.last_inference;
  
  return (
    <>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-amber-300 p-3 text-sm"
        >
          API gagal diakses. Tekan Muat ulang untuk mencoba lagi. Data lama
          mungkin ditampilkan.
        </p>
      )}
      {!current ? (
        error ? (
          <p className="text-sm text-muted-foreground">Data tidak tersedia.</p>
        ) : (
          <PageLoader label="Memuat diagnostik…" />
        )
      ) : (
        <>
          {!reading && (
            <p role="status" className="rounded-lg border bg-muted p-3 text-sm">
              Belum ada data dari perangkat ini.
            </p>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel
              title="Informasi perangkat"
              rows={[
                ["ID perangkat", slot.deviceId],
                ["Arsitektur", slot.label],
                ["Nomor board", diagnostic?.board_id?.toString() ?? "—"],
                ["Label", diagnostic?.label ?? slot.label],
                ["Versi firmware", diagnostic?.firmware_version ?? "—"],
                ["Terakhir diterima", formatDiagTime(current.received)],
              ]}
            />
            <Panel
              title="Kondisi sistem"
              rows={[
                ["RSSI Wi-Fi", formatWithUnit(diagnostic?.wifi_rssi, "dBm")],
                [
                  "Memori bebas (Heap)",
                  formatWithUnit(diagnostic?.free_heap_bytes, "byte"),
                ],
                [
                  "Kartu SD",
                  diagnostic?.sd_card_ok == null
                    ? "—"
                    : diagnostic.sd_card_ok
                      ? "Siap"
                      : "Tidak siap",
                ],
                [
                  "Interval kirim",
                  formatWithUnit(diagnostic?.interval_minutes, "menit"),
                ],
                [
                  "Diagnostik diterima",
                  formatDiagTime(diagnostic?.diagnostic_received_at),
                ],
              ]}
            />
            <Panel
              title="Pembacaan sensor"
              rows={[
                [
                  SENSORS.soil_pct[0],
                  formatWithUnit(reading?.soil_pct, SENSORS.soil_pct[1]),
                ],
                [
                  SENSORS.temp_c[0],
                  formatWithUnit(reading?.temp_c, SENSORS.temp_c[1]),
                ],
                [
                  SENSORS.humidity_pct[0],
                  formatWithUnit(
                    reading?.humidity_pct,
                    SENSORS.humidity_pct[1],
                  ),
                ],
                [
                  SENSORS.light_lux[0],
                  formatWithUnit(reading?.light_lux, SENSORS.light_lux[1]),
                ],
                ["Waktu baca", formatDiagTime(reading?.observed_at)],
              ]}
            />
            <Panel
              title="Inferensi terakhir"
              rows={[
                ["Estimasi", formatWithUnit(inference?.estimation_pct, "%")],
                [
                  "Waktu inferensi",
                  formatWithUnit(inference?.inference_us, "µs"),
                ],
                [
                  inference?.time_source === "run_created_at"
                    ? "Sesi dibuat"
                    : "Diterima",
                  formatDiagTime(inference?.received_at ?? inference?.event_at),
                ],
                ["Sumber", inference?.kind ?? "—"],
                [
                  "Waktu respons perangkat",
                  formatWithUnit(inference?.response_us, "µs"),
                ],
                ["ID sesi", inference?.run_id ?? "—"],
                ["ID model", inference?.model_id ?? "—"],
                ["Status", inference?.status ?? "—"],
                ["Keterangan", inference?.reason ?? "—"],
              ]}
            />
          </div>
          <section className="overflow-x-auto rounded-xl border bg-card p-5">
            <h2 className="mb-4 font-semibold">Log aktivitas</h2>
            {!current.events.length ? (
              <p className="text-sm text-muted-foreground">
                Belum ada aktivitas tercatat.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Jenis</th>
                    <th>Status</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {current.events.map((event, index) => (
                    <tr key={index} className="border-t">
                      <td className="py-2">
                        {formatDiagTime(event.received_at ?? event.event_at)}
                        {event.time_source === "run_created_at" &&
                          " (sesi dibuat)"}
                      </td>
                      <td>{event.kind}</td>
                      <td>{event.status}</td>
                      <td>{event.reason ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </>
  );
}
