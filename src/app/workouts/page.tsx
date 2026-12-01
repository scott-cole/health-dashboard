import Link from "next/link";
import { getDashboardData } from "@/lib/db";
import { formatDay, formatMinutes, formatNumber } from "@/lib/metrics";

export const dynamic = "force-dynamic";
export const metadata = { title: "Workouts — Pulse" };

export default async function WorkoutsPage() {
  const { days } = await getDashboardData(365);
  const workouts = days
    .flatMap((day) => (day.workouts ?? []).map((workout) => ({ date: day.date, ...workout })))
    .reverse();

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1>Workouts</h1>
          <p>Sessions logged from Apple Health. Full tracking comes in the next phase.</p>
        </div>
      </div>

      {workouts.length === 0 ? (
        <div className="empty-state">
          <h2>No workouts yet</h2>
          <p>Send workout records in your JSON payload and they will appear here.</p>
          <Link className="button" href="/setup">See the payload format</Link>
        </div>
      ) : (
        <section className="card table-panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">All sessions</h2>
              <p className="panel-subtitle">{workouts.length} workouts</p>
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr><th>Date</th><th>Type</th><th>Duration</th><th>Distance</th><th>Energy</th></tr>
              </thead>
              <tbody>
                {workouts.map((workout, index) => (
                  <tr key={`${workout.date}-${workout.type}-${index}`}>
                    <td>{formatDay(workout.date)}</td>
                    <td>{workout.type}</td>
                    <td>{formatMinutes(workout.minutes)}</td>
                    <td>{workout.distanceKm ? `${formatNumber(workout.distanceKm, 1)} km` : "—"}</td>
                    <td>{workout.calories ? `${formatNumber(workout.calories)} kcal` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
