import { ChevronRight, LogOut, RefreshCw } from "lucide-react"
import { useState } from "react"
import { SESSION_ENDED } from "@/lib/api"
import { authApi } from "@/api/authApi"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/ThemeToggle"

type Props = { page: { label: string; group: string }; busy: boolean; refresh: () => void }
export function AppHeader({ page, busy, refresh }: Props) {
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState(false)
  async function logout() {
    setLeaving(true)
    setError(false)
    try {
      await authApi.logout()
      window.dispatchEvent(new Event(SESSION_ENDED))
    } catch {
      setError(true)
      setLeaving(false)
    }
  }
  return <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card px-4 sm:px-7">
    <SidebarTrigger className="cursor-pointer" aria-label="Buka atau tutup navigasi" />
    <span className="mr-1 h-5 border-l" />
    <span className="hidden text-sm text-muted-foreground sm:block">{page.group}</span>
    <ChevronRight className="hidden size-3.5 text-muted-foreground sm:block" />
    <span className="truncate text-sm font-medium">{page.label}</span>
    <Button className="ml-auto cursor-pointer bg-card" variant="outline" size="sm" disabled={busy} onClick={refresh} aria-label="Muat ulang">
      <RefreshCw className={busy ? "animate-spin" : ""} />
    </Button>
    <ThemeToggle />
    <Button variant="ghost" size="sm" aria-label="Keluar" onClick={logout} disabled={leaving}>
      <LogOut /><span className="hidden sm:inline">Keluar</span>
    </Button>
    {error && <p className="absolute top-full right-4 rounded border bg-card p-3 text-sm text-destructive" role="alert">
      Gagal keluar. Periksa koneksi dan coba lagi.
    </p>}
  </header>
}
