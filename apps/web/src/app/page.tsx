import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { dashboardFixture } from "@/domain/dashboard";

export default function HomePage() {
  return <DashboardPage data={dashboardFixture} />;
}
