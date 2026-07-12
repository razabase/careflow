export type AppointmentSummary = {
  id: string;
  patient: string;
  time: string;
  type: "In-person" | "Video";
  status: "Checked in" | "Confirmed" | "Waiting";
  clinician: string;
};

export type DashboardViewModel = {
  clinicName: string;
  dateLabel: string;
  metrics: Array<{ label: string; value: string; change: string; positive: boolean }>;
  appointments: AppointmentSummary[];
};

// The page accepts this typed view model; API wiring is added after authentication.
export const dashboardView: DashboardViewModel = {
  clinicName: "Northstar Family Clinic",
  dateLabel: "Thursday, July 11",
  metrics: [
    { label: "Appointments", value: "28", change: "+12%", positive: true },
    { label: "Patients checked in", value: "14", change: "50% today", positive: true },
    { label: "Average wait", value: "8 min", change: "2 min faster", positive: true },
    { label: "Today’s collection", value: "₹42,860", change: "+8.4%", positive: true },
  ],
  appointments: [
    { id: "apt-01", patient: "Aarav Mehta", time: "09:20", type: "In-person", status: "Checked in", clinician: "Dr. I. Shah" },
    { id: "apt-02", patient: "Naina Kapoor", time: "09:40", type: "Video", status: "Confirmed", clinician: "Dr. I. Shah" },
    { id: "apt-03", patient: "Rohan Iyer", time: "10:00", type: "In-person", status: "Waiting", clinician: "Dr. K. Roy" },
    { id: "apt-04", patient: "Diya Malhotra", time: "10:20", type: "In-person", status: "Confirmed", clinician: "Dr. K. Roy" },
  ],
};
