export default function Home() {
  return (
    <main>
      <h1>Health Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border p-6">
          <h2>Steps</h2>
        </div>
        <div className="rounded-xl border p-6">
          <h2>Sleep</h2>
        </div>
        <div className="rounded-xl border p-6">
          <h2>Heart Rate</h2>
        </div>
        <div className="rounded-xl border p-6">
          <h2>Active Energy</h2>
        </div>
      </div>
    </main>
  );
}
