"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Database, History, LayoutDashboard, Settings2 } from "lucide-react";

const links = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/history", label: "History", icon: History },
  { href: "/workouts", label: "Workouts", icon: Activity },
  { href: "/setup", label: "Data sources", icon: Database },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">
          <Activity size={16} strokeWidth={2.6} />
        </span>
        <div>
          <div className="brand-name">PULSE</div>
          <div className="brand-sub">Health OS</div>
        </div>
      </div>

      <nav>
        <div className="nav-group-label">Dashboard</div>
        <div className="nav-list">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-link${pathname === href ? " active" : ""}`}
            >
              <Icon />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <p>SYNC STATUS</p>
        <strong>HealthKit → JSON → Pulse</strong>
      </div>
    </aside>
  );
}
