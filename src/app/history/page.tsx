import HistoryView from "@/components/HistoryView";
import { getDashboardData } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const { days } = await getDashboardData(365);

  return <HistoryView days={days} />;
}
