import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router"
import { AppLayout } from "@/components/layout/AppLayout"
import { lazy, Suspense, useEffect, useState } from "react"
import { ApiError, SESSION_ENDED } from "@/lib/api"
import { authApi } from "@/api/authApi"
import { Login } from "@/pages/Login"
import { Button } from "@/components/ui/button"
import { Dashboard } from "@/pages/Dashboard"
import { Benchmark } from "@/pages/Benchmark/Benchmark"
import { DeviceMonitor } from "@/pages/DeviceMonitor"
import { PageLoader } from "@/components/PageLoader"

const DataLogger = lazy(() => import("@/pages/DataLogger").then(m => ({ default: m.DataLogger })))
const SESSION_CHECK_MS = 60_000

export type ViewContext = { refreshKey: number; refresh: () => void }

function AppRoutes() {
  const { pathname } = useLocation()
  const [state, setState] = useState<"checking" | "signed-in" | "guest" | "offline">("checking")
  useEffect(() => {
    const ended = () => setState("guest")
    window.addEventListener(SESSION_ENDED, ended)
    return () => window.removeEventListener(SESSION_ENDED, ended)
  }, [])
  useEffect(() => {
    if (state !== "signed-in") return
    const controller = new AbortController()
    let pending = false
    async function checkSession() {
      if (document.hidden || pending) return
      pending = true
      try { await authApi.me(controller.signal) }
      catch { /* Klien API menangani 401. Gangguan koneksi tidak membatalkan sesi. */ }
      finally { pending = false }
    }
    const timer = window.setInterval(checkSession, SESSION_CHECK_MS)
    document.addEventListener("visibilitychange", checkSession)
    window.addEventListener("pageshow", checkSession)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", checkSession)
      window.removeEventListener("pageshow", checkSession)
    }
  }, [state])
  useEffect(() => {
    if (state !== "checking") return
    const controller = new AbortController()
    authApi.me(controller.signal).then(() => {
      if (!controller.signal.aborted) setState("signed-in")
    }).catch(error => {
      if (!controller.signal.aborted) setState(error instanceof ApiError && error.status === 401 ? "guest" : "offline")
    })
    return () => controller.abort()
  }, [state])
  if (state === "checking") return <PageLoader label="Memeriksa sesi…" />
  if (state === "offline") return <main className="grid min-h-dvh place-content-center justify-items-center gap-4">
    <p role="alert">Server tidak dapat dihubungi.</p>
    <Button onClick={() => setState("checking")}>Coba lagi</Button>
  </main>
  if (state === "guest") return pathname === "/login"
    ? <Login onSuccess={() => setState("signed-in")} />
    : <Navigate replace to="/login" />
  if (pathname === "/login") return <Navigate replace to="/" />
  return <Routes>
    <Route element={<AppLayout />}>
      <Route index element={<Dashboard />} />
      <Route path="devices" element={<DeviceMonitor />} />
      <Route path="data-logger" element={<Suspense fallback={<PageLoader label="Memuat Data Logger…" />}><DataLogger /></Suspense>} />
      <Route path="benchmark" element={<Benchmark />} />
    </Route>
    <Route path="*" element={<Navigate replace to="/" />} />
  </Routes>
}
export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}
