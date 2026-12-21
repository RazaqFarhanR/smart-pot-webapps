import { useSearchParams } from "react-router"
import { SegmentedChoice } from "@/components/SegmentedChoice"

export function PageControls({ path }: { path: string }) {
  const [searchParams, setSearchParams] = useSearchParams()
  if (path === "/benchmark") {
    const mode = searchParams.get("mode") === "replay" ? "replay" : "quick_snapshot"
    return <SegmentedChoice label="Jenis pengujian" value={mode}
      options={[{ value: "quick_snapshot", label: "Quick Snapshot" }, { value: "replay", label: "Replay" }]}
      onChange={value => { if (value !== mode) setSearchParams({ mode: value }) }} />
  }
  if (path === "/devices") {
    const board = searchParams.get("board") === "cloud" ? "cloud" : "edge"
    return <SegmentedChoice label="Pilih perangkat" value={board}
      options={[{ value: "edge", label: "Edge" }, { value: "cloud", label: "Cloud" }]}
      onChange={value => { if (value !== board) setSearchParams({ board: value }) }} />
  }
  return null
}
