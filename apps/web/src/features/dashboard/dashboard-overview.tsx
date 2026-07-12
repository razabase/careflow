"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, CalendarPlus, ChevronRight, Clock3, MoreHorizontal, UsersRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { NewAppointmentDialog } from "@/features/appointments/new-appointment-dialog";
import type { AppointmentSummary, DashboardViewModel } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

const statusStyles = {
  "Checked in": "bg-emerald-50 text-emerald-700 ring-emerald-100",
  Confirmed: "bg-sky-50 text-sky-700 ring-sky-100",
  Waiting: "bg-amber-50 text-amber-700 ring-amber-100",
};

export function DashboardOverview({ dashboard }: { dashboard: DashboardViewModel }) {
  const [appointments, setAppointments] = useState(dashboard.appointments);
  const [bookingOpen, setBookingOpen] = useState(false);

  function addAppointment(appointment: AppointmentSummary) {
    setAppointments((current) => [...current, appointment].sort((left, right) => left.time.localeCompare(right.time)));
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 lg:py-10">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-brand">{dashboard.dateLabel}</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Good morning, Isha</h1>
          <p className="mt-2 text-sm text-muted">Here’s how your clinic is moving today.</p>
        </div>
        <Button onClick={() => setBookingOpen(true)}><CalendarPlus size={17} /> New appointment</Button>
      </section>

      <section aria-label="Daily metrics" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboard.metrics.map((metric, index) => (
          <motion.article key={metric.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }} className="rounded-2xl border border-line bg-surface p-5 shadow-panel">
            <div className="flex items-start justify-between"><p className="text-sm font-medium text-muted">{metric.label}</p><span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand"><ArrowUpRight size={16} /></span></div>
            <p className="mt-4 text-3xl font-bold tracking-tight">{metric.value}</p>
            <p className={cn("mt-2 text-xs font-semibold", metric.positive ? "text-emerald-600" : "text-rose-600")}>{metric.change} <span className="font-normal text-muted">from last week</span></p>
          </motion.article>
        ))}
      </section>

      <section className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(19rem,0.9fr)]">
        <article className="overflow-hidden rounded-2xl border border-line bg-surface shadow-panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-5 sm:px-6">
            <div><h2 className="font-bold tracking-tight">Today’s appointments</h2><p className="mt-1 text-xs text-muted">{dashboard.appointments.length} of 28 appointments shown</p></div>
            <Button asChild variant="ghost"><Link href="/appointments">View calendar <ChevronRight size={16} /></Link></Button>
          </div>
          <div className="divide-y divide-line">
            {appointments.map((appointment) => (
              <div key={appointment.id} className="grid grid-cols-[52px_1fr_auto] items-center gap-3 px-5 py-4 sm:grid-cols-[68px_1fr_auto_auto] sm:px-6">
                <time className="text-sm font-semibold tabular-nums">{appointment.time}</time>
                <div><p className="text-sm font-semibold">{appointment.patient}</p><p className="mt-1 text-xs text-muted">{appointment.clinician} · {appointment.type}</p></div>
                <span className={cn("hidden rounded-full px-2.5 py-1 text-xs font-semibold ring-1 sm:block", statusStyles[appointment.status])}>{appointment.status}</span>
                <Link href="/appointments" aria-label={`View appointment for ${appointment.patient}`} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><MoreHorizontal size={18} /></Link>
              </div>
            ))}
          </div>
        </article>

        <div className="space-y-6">
          <article className="rounded-2xl bg-slate-900 p-6 text-white shadow-panel">
            <p className="text-sm font-medium text-slate-300">Live queue</p>
            <div className="mt-4 flex items-end justify-between"><div><p className="text-4xl font-bold">06</p><p className="mt-1 text-sm text-slate-300">patients waiting</p></div><span className="grid size-11 place-items-center rounded-xl bg-emerald-400 text-slate-950"><UsersRound size={20} /></span></div>
            <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-sm"><span className="text-slate-300">Next: Aarav Mehta</span><Link href="/queue" className="font-semibold text-emerald-300 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">Call next</Link></div>
          </article>
          <article className="rounded-2xl border border-line bg-surface p-6 shadow-panel">
            <div className="flex items-center justify-between"><div><h2 className="font-bold tracking-tight">Focus time</h2><p className="mt-1 text-xs text-muted">Your next gap</p></div><Clock3 className="text-brand" size={20} /></div>
            <div className="mt-5 flex items-center gap-4"><div className="grid size-12 place-items-center rounded-xl bg-brand/10 text-lg font-bold text-brand">15</div><div><p className="text-sm font-semibold">minutes at 11:45</p><p className="mt-1 text-xs text-muted">Perfect for notes or a breather.</p></div></div>
          </article>
        </div>
      </section>
      <NewAppointmentDialog open={bookingOpen} onClose={() => setBookingOpen(false)} onCreated={addAppointment} />
    </div>
  );
}
