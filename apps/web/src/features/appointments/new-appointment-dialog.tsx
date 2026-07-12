"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarPlus, LoaderCircle, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import type { AppointmentSummary } from "@/lib/dashboard";

const appointmentSchema = z.object({
  patientName: z.string().trim().min(2, "Enter the patient’s full name.").max(160),
  doctorName: z.string().trim().min(2, "Enter the clinician’s name.").max(160),
  startsAt: z.string().min(1, "Choose an appointment time."),
});

type AppointmentForm = z.infer<typeof appointmentSchema>;

type CreatedAppointment = {
  id: string;
  patient_name: string;
  doctor_name: string;
  starts_at: string;
  status: "confirmed";
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
const localTenantId = "local-clinic";

function defaultStartsAt(): string {
  const time = new Date();
  time.setMinutes(time.getMinutes() + 30, 0, 0);
  const timezoneOffset = time.getTimezoneOffset() * 60_000;
  return new Date(time.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

export function NewAppointmentDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (appointment: AppointmentSummary) => void;
}) {
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const form = useForm<AppointmentForm>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: { patientName: "", doctorName: "Dr. Isha Shah", startsAt: defaultStartsAt() },
  });

  if (!open) return null;

  async function submit(values: AppointmentForm) {
    setSubmissionError(null);
    try {
      const response = await fetch(`${apiBaseUrl}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Tenant-ID": localTenantId },
        body: JSON.stringify({
          patient_name: values.patientName,
          doctor_name: values.doctorName,
          starts_at: new Date(values.startsAt).toISOString(),
          duration_minutes: 20,
        }),
      });
      const body = (await response.json()) as CreatedAppointment | { error?: { message?: string } };
      if (!response.ok || !("id" in body)) {
        throw new Error("error" in body ? body.error?.message : "Could not create the appointment.");
      }
      const created = body as CreatedAppointment;
      onCreated({
        id: created.id,
        patient: created.patient_name,
        clinician: created.doctor_name,
        time: new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(created.starts_at)),
        type: "In-person",
        status: "Confirmed",
      });
      form.reset({ patientName: "", doctorName: values.doctorName, startsAt: defaultStartsAt() });
      onClose();
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : "Could not create the appointment.");
    }
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="new-appointment-title">
      <button aria-label="Close appointment dialog" className="absolute inset-0 bg-slate-950/45" onClick={onClose} />
      <section className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-medium text-brand">Appointments</p><h2 id="new-appointment-title" className="mt-1 text-2xl font-bold tracking-tight">Book an appointment</h2><p className="mt-2 text-sm text-muted">The booking is saved to the clinic calendar immediately.</p></div><Button aria-label="Close appointment dialog" variant="ghost" onClick={onClose}><X size={18} /></Button></div>
        <form className="mt-6 space-y-4" onSubmit={form.handleSubmit(submit)}>
          <label className="block text-sm font-semibold">Patient name<input autoFocus className="mt-1.5 w-full rounded-xl border border-line px-3 py-2.5 font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" {...form.register("patientName")} /></label>
          {form.formState.errors.patientName ? <p className="-mt-2 text-xs text-rose-600">{form.formState.errors.patientName.message}</p> : null}
          <label className="block text-sm font-semibold">Clinician<input className="mt-1.5 w-full rounded-xl border border-line px-3 py-2.5 font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" {...form.register("doctorName")} /></label>
          <label className="block text-sm font-semibold">Date and time<input type="datetime-local" className="mt-1.5 w-full rounded-xl border border-line px-3 py-2.5 font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" {...form.register("startsAt")} /></label>
          {form.formState.errors.startsAt ? <p className="-mt-2 text-xs text-rose-600">{form.formState.errors.startsAt.message}</p> : null}
          {submissionError ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{submissionError}</p> : null}
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? <LoaderCircle className="animate-spin" size={17} /> : <CalendarPlus size={17} />}{form.formState.isSubmitting ? "Booking…" : "Confirm booking"}</Button></div>
        </form>
      </section>
    </div>
  );
}
