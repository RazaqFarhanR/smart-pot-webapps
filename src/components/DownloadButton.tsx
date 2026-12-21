import { useState, type ReactNode } from "react"
import { download } from "@/lib/api"
import { Button } from "@/components/ui/button"

export function DownloadButton({ path, children }: { path: string; children: ReactNode }) {
  const [isDownloading, setIsDownloading] = useState(false)
  const [failed, setFailed] = useState(false)
  async function handleDownload() {
    setIsDownloading(true)
    setFailed(false)
    try { await download(path) }
    catch { setFailed(true) }
    finally { setIsDownloading(false) }
  }
  return <span className="inline-flex flex-col gap-1">
    <Button variant="outline" onClick={handleDownload} disabled={isDownloading}>{isDownloading ? "Mengunduh…" : children}</Button>
    {failed && <small role="alert" className="text-destructive">Unduhan gagal. Coba lagi.</small>}
  </span>
}
