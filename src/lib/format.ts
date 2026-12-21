export const SENSORS = {
  soil_pct: ["Kandungan Air dalam Tanah", "%"],
  temp_c: ["Suhu", "°C"],
  humidity_pct: ["Kelembapan udara", "%"],
  light_lux: ["Intensitas cahaya", "lux"],
} as const

export type SensorKey = keyof typeof SENSORS
export const SENSOR_KEYS = Object.keys(SENSORS) as SensorKey[]

const fullTime = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit", month: "short", year: "numeric",
  hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short",
})
const shortTime = new Intl.DateTimeFormat("id-ID", { timeZoneName: "short" })

export const formatTime = (value: string | null | undefined, full = false) =>
  value ? (full ? fullTime : shortTime).format(new Date(value)) : "—"

export const formatNumber = (value: number | null | undefined, maxDigits = 2) =>
  value == null ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: maxDigits }).format(value)
