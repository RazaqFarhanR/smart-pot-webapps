import { useEffect, useState } from "react"
import { Outlet, useLocation } from "react-router"
import { TooltipProvider } from "@/components/ui/tooltip"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "./AppSidebar"
import { AppHeader } from "./AppHeader"
import { PageControls } from "./PageControls"
import { pages } from "@/navigation"
import { systemApi } from "@/api/systemApi"

export type Services = { api: string; mqtt: string }

export function AppLayout() {
  const { pathname } = useLocation()
  const page = pages.find(p => p.path === pathname) ?? pages[0]
  const [refreshKey, setRefreshKey] = useState(0)
  const refresh = () => setRefreshKey(n => n + 1)
  const [status, setStatus] = useState<Services | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setStatus(null)
    Promise.allSettled([
      systemApi.health(signal),
      systemApi.ready(signal),
    ]).then(([health, ready]) => {
      if (signal.aborted) return
      const mqtt = ready.status === "fulfilled" ? ready.value.mqtt : null
      setStatus({
        api: health.status === "fulfilled" && health.value.status === "ok" ? "Aktif" : "Tidak tersedia",
        mqtt: mqtt === "subscribed" ? "Terhubung" : mqtt === "disabled" ? "Nonaktif" : "Tidak diketahui",
      })
    })
    return () => controller.abort()
  }, [refreshKey, page])

  return <TooltipProvider delayDuration={0}>
    <SidebarProvider>
      <AppSidebar status={status} />
      <SidebarInset className="min-w-0">
        <AppHeader page={page} busy={!status} refresh={refresh} />
        <div className="mx-auto w-full max-w-360 space-y-6 p-5 sm:p-8 lg:p-10">
          <header className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-[28px] font-semibold tracking-tight">{page.label}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{page.hint}</p>
            </div>
            {(pathname === "/benchmark" || pathname === "/devices") &&
              <div className="w-full md:w-80"><PageControls path={pathname} /></div>}
          </header>
          <Outlet context={{ refreshKey, refresh }} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  </TooltipProvider>
}
