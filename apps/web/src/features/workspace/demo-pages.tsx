"use client";

import { CheckCircle2, CreditCard, Plus, Search, Settings, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

const pageClass = "mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:py-10";
const panelClass = "mt-8 overflow-hidden rounded-2xl border border-line bg-white shadow-panel";

type Patient = { id: number; name: string; phone: string; lastVisit: string; status: "Active" | "New" };
const initialPatients: Patient[] = [
  { id: 1, name: "Aarav Mehta", phone: "+91 98765 43210", lastVisit: "Today", status: "Active" },
  { id: 2, name: "Naina Kapoor", phone: "+91 98321 22010", lastVisit: "04 Jul 2026", status: "Active" },
  { id: 3, name: "Rohan Iyer", phone: "+91 98880 14002", lastVisit: "New patient", status: "New" },
];

export function PatientsDemoPage() {
  const [patients, setPatients] = useState(initialPatients);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const visible = useMemo(() => patients.filter((patient) => `${patient.name} ${patient.phone}`.toLowerCase().includes(query.toLowerCase())), [patients, query]);
  function addPatient() { if (!name.trim() || !phone.trim()) return; setPatients((current) => [{ id: Date.now(), name: name.trim(), phone: phone.trim(), lastVisit: "New patient", status: "New" }, ...current]); setName(""); setPhone(""); setAdding(false); }
  return <div className={pageClass}><p className="text-sm font-medium text-brand">Patient directory</p><div className="mt-1 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="text-3xl font-bold tracking-tight">Patients</h1><p className="mt-2 text-sm text-muted">Find patients and register a new profile.</p></div><Button onClick={() => setAdding(true)}><Plus size={17} /> Add patient</Button></div>
    <section className={panelClass}><div className="border-b border-line p-5"><label className="flex max-w-md items-center gap-2 rounded-xl border border-line bg-slate-50 px-3 py-2"><Search size={17} className="text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or phone" className="w-full bg-transparent text-sm outline-none" /></label></div><div className="divide-y divide-line">{visible.map((patient) => <div key={patient.id} className="flex items-center justify-between px-5 py-4"><div><p className="font-semibold">{patient.name}</p><p className="mt-1 text-sm text-muted">{patient.phone} · Last visit: {patient.lastVisit}</p></div><span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">{patient.status}</span></div>)}{visible.length === 0 ? <p className="p-8 text-center text-sm text-muted">No patients match this search.</p> : null}</div></section>
    {adding ? <div className="fixed inset-0 z-[60] grid place-items-center p-4"><button className="absolute inset-0 bg-slate-950/45" aria-label="Close" onClick={() => setAdding(false)} /><form onSubmit={(event) => { event.preventDefault(); addPatient(); }} className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-bold">Register patient</h2><label className="mt-5 block text-sm font-semibold">Full name<input autoFocus value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-brand" /></label><label className="mt-4 block text-sm font-semibold">Phone number<input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-brand" /></label><div className="mt-6 flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit">Save patient</Button></div></form></div> : null}
  </div>;
}

type QueueItem = { id: number; name: string; clinician: string; status: "Waiting" | "In consultation" | "Called" };
export function QueueDemoPage() {
  const [queue, setQueue] = useState<QueueItem[]>([{ id: 1, name: "Aarav Mehta", clinician: "Dr. Isha Shah", status: "Waiting" }, { id: 2, name: "Rohan Iyer", clinician: "Dr. K. Roy", status: "Waiting" }, { id: 3, name: "Diya Malhotra", clinician: "Dr. K. Roy", status: "Called" }]);
  function callNext() { setQueue((current) => { const next = current.find((item) => item.status === "Waiting"); return next ? current.map((item) => item.id === next.id ? { ...item, status: "Called" } : item) : current; }); }
  function complete(id: number) { setQueue((current) => current.filter((item) => item.id !== id)); }
  return <div className={pageClass}><p className="text-sm font-medium text-brand">Patient flow</p><div className="mt-1 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="text-3xl font-bold tracking-tight">Live queue</h1><p className="mt-2 text-sm text-muted">Call the next patient and update their visit status.</p></div><Button onClick={callNext}>Call next patient</Button></div><section className={panelClass}><div className="divide-y divide-line">{queue.map((item, index) => <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-5"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-sm font-bold text-brand">{index + 1}</span><div><p className="font-semibold">{item.name}</p><p className="mt-1 text-sm text-muted">{item.clinician}</p></div></div><div className="flex items-center gap-3"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">{item.status}</span><Button variant="secondary" onClick={() => complete(item.id)}>Complete</Button></div></div>)}{queue.length === 0 ? <p className="p-10 text-center text-sm text-muted">The waiting queue is clear.</p> : null}</div></section></div>;
}

type Invoice = { id: string; patient: string; amount: string; status: "Due" | "Paid" };
export function BillingDemoPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([{ id: "INV-1042", patient: "Aarav Mehta", amount: "₹1,200", status: "Due" }, { id: "INV-1041", patient: "Naina Kapoor", amount: "₹850", status: "Paid" }, { id: "INV-1040", patient: "Rohan Iyer", amount: "₹2,400", status: "Due" }]);
  function recordPayment(id: string) { setInvoices((current) => current.map((invoice) => invoice.id === id ? { ...invoice, status: "Paid" } : invoice)); }
  return <div className={pageClass}><p className="text-sm font-medium text-brand">Financial operations</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Billing</h1><p className="mt-2 text-sm text-muted">Review invoices and record payments.</p><section className={panelClass}><div className="divide-y divide-line">{invoices.map((invoice) => <div key={invoice.id} className="flex items-center justify-between gap-4 px-5 py-5"><div><p className="font-semibold">{invoice.id} · {invoice.patient}</p><p className="mt-1 text-sm text-muted">Consultation invoice · {invoice.amount}</p></div><div className="flex items-center gap-3"><span className={invoice.status === "Paid" ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700" : "rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700"}>{invoice.status}</span>{invoice.status === "Due" ? <Button variant="secondary" onClick={() => recordPayment(invoice.id)}><CreditCard size={16} /> Record payment</Button> : <CheckCircle2 size={20} className="text-emerald-600" />}</div></div>)}</div></section></div>;
}

export function SettingsDemoPage() {
  const [reminders, setReminders] = useState(true); const [video, setVideo] = useState(true); const [saved, setSaved] = useState(false);
  return <div className={pageClass}><p className="text-sm font-medium text-brand">Clinic configuration</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Settings</h1><p className="mt-2 text-sm text-muted">Control the local clinic workflow.</p><section className={`${panelClass} p-6`}><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand"><Settings size={19} /></span><div><h2 className="font-bold">Appointment preferences</h2><p className="text-sm text-muted">These changes are saved for this workspace session.</p></div></div><div className="mt-7 space-y-5"><Toggle label="Send appointment reminders" checked={reminders} onChange={setReminders} /><Toggle label="Allow video consultations" checked={video} onChange={setVideo} /></div><div className="mt-7 flex items-center gap-4"><Button onClick={() => setSaved(true)}>Save changes</Button>{saved ? <span className="text-sm font-semibold text-emerald-600">Changes saved</span> : null}</div></section></div>;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) { return <label className="flex items-center justify-between gap-4 rounded-xl border border-line p-4"><span className="text-sm font-semibold">{label}</span><button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-7 w-12 rounded-full transition-colors ${checked ? "bg-brand" : "bg-slate-300"}`}><span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} /></button></label>; }
