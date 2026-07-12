"use client";

import {
  Bell,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Menu,
  Settings,
  Stethoscope,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/patients", label: "Patients", icon: UsersRound },
  { href: "/queue", label: "Live queue", icon: ClipboardList },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
];

function Sidebar({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);

  return (
    <aside className={cn("flex h-full w-72 flex-col border-r border-line bg-white px-4 py-5", mobile && "shadow-2xl")}>
      <div className="mb-9 flex items-center justify-between px-2">
        <Link className="flex items-center gap-3" href="/dashboard" onClick={() => setSidebarOpen(false)}>
          <span className="grid size-10 place-items-center rounded-xl bg-brand text-white"><Stethoscope size={21} /></span>
          <span><span className="block text-base font800 font-bold tracking-tight">CareFlow</span><span className="block text-xs text-muted">Clinical workspace</span></span>
        </Link>
        {mobile ? <Button aria-label="Close navigation" variant="ghost" onClick={() => setSidebarOpen(false)}><X size={18} /></Button> : null}
      </div>

      <nav aria-label="Primary navigation" className="space-y-1">
        <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Workspace</p>
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href} onClick={() => setSidebarOpen(false)} className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-brand/10 text-brand" : "text-muted hover:bg-slate-50 hover:text-ink",
            )}>
              <Icon size={18} strokeWidth={active ? 2.3 : 1.8} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl bg-slate-900 p-4 text-white">
        <p className="text-sm font-semibold">Need a hand?</p>
        <p className="mt-1 text-xs leading-5 text-slate-300">Get tailored support for your clinic operations.</p>
        <a href="mailto:support@careflow.example?subject=CareFlow%20clinic%20support" className="mt-3 inline-flex text-xs font-semibold text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">Contact support →</a>
      </div>
    </aside>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[18rem_1fr]">
      <div className="hidden lg:block"><Sidebar /></div>
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button aria-label="Close navigation" className="absolute inset-0 bg-slate-950/30" onClick={() => setSidebarOpen(false)} />
          <div className="relative h-full w-72"><Sidebar mobile /></div>
        </div>
      ) : null}
      <main className="min-w-0">
        <header className="flex h-[73px] items-center justify-between border-b border-line bg-white px-5 sm:px-8">
          <Button aria-label="Open navigation" variant="ghost" className="lg:hidden" onClick={toggleSidebar}><Menu size={20} /></Button>
          <div className="hidden items-center gap-2 text-sm text-muted lg:flex"><span>Northstar Family Clinic</span><ChevronDown size={15} /></div>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <div className="relative">
              <button aria-label="Notifications" aria-expanded={notificationsOpen} aria-controls="notification-panel" onClick={() => { setNotificationsOpen((open) => !open); setProfileOpen(false); }} className="relative grid size-10 place-items-center rounded-full text-muted hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Bell size={19} /><span className="absolute right-2 top-2 size-2 rounded-full bg-rose-500 ring-2 ring-white" /></button>
              {notificationsOpen ? <div id="notification-panel" role="status" className="absolute right-0 z-20 mt-2 w-80 rounded-2xl border border-line bg-white p-4 shadow-panel"><p className="text-sm font-semibold text-ink">Notifications</p><p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-muted">Aarav Mehta has checked in for their 09:20 appointment.</p></div> : null}
            </div>
            <div className="relative">
              <button aria-label="Open profile menu" aria-expanded={profileOpen} aria-controls="profile-menu" onClick={() => { setProfileOpen((open) => !open); setNotificationsOpen(false); }} className="flex items-center gap-2 rounded-full p-1 pr-2 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                <span className="grid size-8 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">IS</span>
                <span className="hidden text-xs font-semibold sm:block">Dr. Isha Shah</span>
                <ChevronDown size={14} className="hidden text-muted sm:block" />
              </button>
              {profileOpen ? <div id="profile-menu" className="absolute right-0 z-20 mt-2 w-48 rounded-2xl border border-line bg-white p-2 shadow-panel"><p className="px-3 py-2 text-xs font-semibold text-muted">Dr. Isha Shah</p><Link href="/settings" onClick={() => setProfileOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-slate-50">Account settings</Link></div> : null}
            </div>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
