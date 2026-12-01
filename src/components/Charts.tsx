"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DayMetrics } from "@/lib/types";

const axis = { stroke: "#253038", tickLine: false, axisLine: false };
const tooltipStyle = {
  background: "#0d1115",
  border: "1px solid #222a31",
  borderRadius: 9,
  fontSize: 11,
  color: "#f2f6f3",
};

export function StepsChart({ days }: { days: DayMetrics[] }) {
  const data = days.map((day) => ({
    date: day.date.slice(5),
    steps: day.steps ?? 0,
  }));

  return (
    <ResponsiveContainer width="100%" height={190}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="stepsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b6ff3d" stopOpacity={0.32} />
            <stop offset="100%" stopColor="#b6ff3d" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#1b2329" vertical={false} />
        <XAxis dataKey="date" {...axis} minTickGap={28} />
        <YAxis {...axis} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={{ color: "#8b9792", marginBottom: 4 }}
          formatter={(value) => [Number(value).toLocaleString(), "Steps"]}
        />
        <Area
          type="monotone"
          dataKey="steps"
          stroke="#b6ff3d"
          strokeWidth={2}
          fill="url(#stepsFill)"
          dot={false}
          activeDot={{ r: 4, fill: "#b6ff3d", stroke: "#07090b", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SleepChart({ days }: { days: DayMetrics[] }) {
  const data = days.map((day) => ({
    date: day.date.slice(5),
    deep: day.sleep?.deep ?? 0,
    core: day.sleep?.core ?? 0,
    rem: day.sleep?.rem ?? 0,
    awake: day.sleep?.awake ?? 0,
  }));

  return (
    <ResponsiveContainer width="100%" height={170}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -26, bottom: 0 }}>
        <CartesianGrid stroke="#1b2329" vertical={false} />
        <XAxis dataKey="date" {...axis} minTickGap={24} />
        <YAxis {...axis} tickFormatter={(v: number) => `${v}m`} />
        <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "#8b9792" }} />
        <Bar dataKey="deep" stackId="sleep" fill="#4fd6ff" radius={[0, 0, 3, 3]} />
        <Bar dataKey="core" stackId="sleep" fill="#6f8dff" />
        <Bar dataKey="rem" stackId="sleep" fill="#a78bfa" />
        <Bar dataKey="awake" stackId="sleep" fill="#ffb84d" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HrvChart({ days }: { days: DayMetrics[] }) {
  const data = days.map((day) => ({
    date: day.date.slice(5),
    hrv: day.hrvMs ?? 0,
    resting: day.heartRate?.resting ?? 0,
  }));

  return (
    <ResponsiveContainer width="100%" height={170}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -26, bottom: 0 }}>
        <CartesianGrid stroke="#1b2329" vertical={false} />
        <XAxis dataKey="date" {...axis} minTickGap={24} />
        <YAxis {...axis} domain={["dataMin - 5", "dataMax + 5"]} />
        <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "#8b9792" }} />
        <Line
          type="monotone"
          dataKey="hrv"
          stroke="#b6ff3d"
          strokeWidth={2}
          dot={false}
          name="HRV (ms)"
        />
        <Line
          type="monotone"
          dataKey="resting"
          stroke="#ffb84d"
          strokeWidth={1.5}
          dot={false}
          name="Resting HR"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
