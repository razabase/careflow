import type { LucideIcon } from "lucide-react";

export function WorkspacePlaceholder({ title, description, icon: Icon }: { title: string; description: string; icon: LucideIcon }) {
  return <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:py-10"><p className="text-sm font-medium text-brand">CareFlow workspace</p><h1 className="mt-1 text-3xl font-bold tracking-tight">{title}</h1><p className="mt-2 text-sm text-muted">{description}</p><section className="mt-8 grid min-h-72 place-items-center rounded-2xl border border-dashed border-line bg-white p-8 text-center shadow-panel"><div><span className="mx-auto grid size-12 place-items-center rounded-xl bg-brand/10 text-brand"><Icon size={23} /></span><h2 className="mt-4 font-bold">{title} workspace</h2><p className="mt-2 max-w-sm text-sm text-muted">This route is available and ready for its domain API integration.</p></div></section></div>;
}
