import { LayoutDashboard, Cpu, Database, Gauge } from "lucide-react"

export const groups = ["Pemantauan", "Data"] as const
export const pages = [
  { path: "/", label: "Dashboard", group: groups[0], icon: LayoutDashboard, hint: "Pantau kondisi terbaru perangkat Edge dan Cloud." },
  { path: "/devices", label: "Device Monitor", group: groups[0], icon: Cpu, hint: "Periksa koneksi dan diagnostik setiap perangkat." },
  { path: "/data-logger", label: "Data Logger", group: groups[1], icon: Database, hint: "Telusuri riwayat sensor dan unduh rekaman CSV." },
  { path: "/benchmark", label: "Benchmark", group: groups[1], icon: Gauge, hint: "Kelola sesi Quick Snapshot dan Replay." },
] as const
