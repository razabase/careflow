"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, CalendarPlus, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { NewAppointmentDialog } from "@/features/appointments/new-appointment-dialog";
import type { AppointmentSummary } from "@/lib/dashboard";

type ApiAppointment = {
  id: string;
  patient_name: string;
  doctor_name: string;
  starts_at: string;
  status: "confirmed";
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

function asSummary(appointment: ApiAppointment): AppointmentSummary {
  return {
    id: appointment.id,
    patient: appointment.patient_name,
    clinician: appointment.doctor_name,
    time: new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(appointment.starts_at)),
    status: "Confirmed",
    type: "In-person",
  };
}

async function getAppointments(): Promise<AppointmentSummary[]> {
  const response = await fetch(`${apiBaseUrl}/appointments`, { headers: { "X-Tenant-ID": "local-clinic" } });
  if (!response.ok) throw new Error("Could not load appointments.");
  return ((await response.json()) as ApiAppointment[]).map(asSummary);
}

export function AppointmentsPage() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const appointments = useQuery({ queryKey: ["appointments", "local-clinic"], queryFn: getAppointments });

  return (
    <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-brand">Clinic calendar</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Appointments</h1><p className="mt-2 text-sm text-muted">Create and review confirmed clinic bookings.</p></div><Button onClick={() => setBookingOpen(true)}><CalendarPlus size={17} /> New appointment</Button></div>
      <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-white shadow-panel">
        <div className="flex items-center gap-3 border-b border-line px-5 py-5"><span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand"><CalendarDays size={19} /></span><div><h2 className="font-bold">Booked appointments</h2><p className="text-xs text-muted">Live data from the clinic API</p></div></div>
        {appointments.isLoading ? <div className="grid min-h-44 place-items-center text-sm text-muted"><LoaderCircle className="mr-2 inline animate-spin" size={17} /> Loading appointments…</div> : null}
        {appointments.isError ? <div className="p-6 text-sm text-rose-700">The appointment API could not be reached. Ensure the Docker API service is running.</div> : null}
        {appointments.data?.length === 0 ? <div className="p-10 text-center"><p className="font-semibold">No appointments yet</p><p className="mt-1 text-sm text-muted">Create the first booking for this clinic.</p></div> : null}
        {appointments.data?.map((appointment) => <div key={appointment.id} className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 last:border-0"><div><p className="font-semibold">{appointment.patient}</p><p className="mt-1 text-sm text-muted">{appointment.clinician} · {appointment.time}</p></div><span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">{appointment.status}</span></div>)}
      </section>
      <NewAppointmentDialog open={bookingOpen} onClose={() => setBookingOpen(false)} onCreated={() => { void appointments.refetch(); }} />
    </div>
  );
}
