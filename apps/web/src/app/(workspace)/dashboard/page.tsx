import { DashboardOverview } from "@/features/dashboard/dashboard-overview";
import { dashboardView } from "@/lib/dashboard";

export default function DashboardPage() {
  return <DashboardOverview dashboard={dashboardView} />;
}
