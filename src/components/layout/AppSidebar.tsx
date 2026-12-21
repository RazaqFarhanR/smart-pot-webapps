import { Link, useLocation } from "react-router"
import { Sprout, Radio, Server } from "lucide-react"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar"
import { groups, pages } from "@/navigation"
import type { Services } from "./AppLayout"

export function AppSidebar({ status }: { status: Services | null }) {
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()
  const close = () => setOpenMobile(false)
  return <Sidebar collapsible="icon">
    <SidebarHeader className="h-16 justify-center border-b">
      <Link to="/" onClick={close} aria-label="Smart Pot" className="flex items-center gap-3 pl-3 group-data-[collapsible=icon]:pl-0">
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-emerald-700 text-white">
          <Sprout className="size-5" />
        </span>
        <span className="whitespace-nowrap text-[19px] font-semibold tracking-tight group-data-[collapsible=icon]:hidden">Smart Pot</span>
      </Link>
    </SidebarHeader>
    <SidebarContent className="gap-1 pt-3">
      {groups.map(group => <SidebarGroup key={group} className="px-3 group-data-[collapsible=icon]:px-2">
        <SidebarGroupLabel className="mb-1 text-[11px] font-semibold uppercase tracking-[.12em] text-muted-foreground">{group}</SidebarGroupLabel>
        <SidebarMenu>
          {pages.filter(p => p.group === group).map(({ path, label, icon: Icon }) =>
            <SidebarMenuItem key={path}>
              <SidebarMenuButton asChild tooltip={label} isActive={path === pathname}
                className="h-10 gap-3 rounded-lg px-3 text-sm data-[active=true]:font-semibold [&_svg]:size-4.5">
                <Link to={path} aria-current={path === pathname ? "page" : undefined} aria-label={label} onClick={close}>
                  <Icon /><span>{label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>)}
        </SidebarMenu>
      </SidebarGroup>)}
    </SidebarContent>
    <SidebarFooter className="gap-4 border-t px-5 py-6 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0" aria-live="polite">
      <span className="text-[11px] font-semibold uppercase tracking-[.12em] text-muted-foreground group-data-[collapsible=icon]:hidden">Koneksi</span>
      {(["api", "mqtt"] as const).map(key => {
        const value = status?.[key] ?? "Memeriksa"
        const Icon = key === "api" ? Server : Radio
        const color = value === "Aktif" || value === "Terhubung" ? "bg-emerald-500" : value === "Tidak tersedia" ? "bg-red-500" : "bg-neutral-400"
        return <div key={key} className="flex items-center gap-2 text-[13px]" title={key.toUpperCase() + " · " + value}>
          <Icon size={16} className="text-muted-foreground" />
          <span className="font-medium group-data-[collapsible=icon]:sr-only">{key.toUpperCase()}</span>
          <span className={"ml-auto size-2 rounded-full " + color} />
          <span className="text-xs text-muted-foreground group-data-[collapsible=icon]:sr-only">{value}</span>
        </div>
      })}
    </SidebarFooter>
  </Sidebar>
}
