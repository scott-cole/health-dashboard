import Dashboard from "@/components/Dashboard";
import { getDashboardData } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { days, mode, lastIngestAt } = await getDashboardData(180);

  return <Dashboard days={days} mode={mode} lastIngestAt={lastIngestAt} />;
}
