"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const palette = ["#22d3ee", "#38bdf8", "#818cf8", "#fbbf24", "#fb7185", "#34d399"];

export function CategoryChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="glass h-[320px] rounded-2xl p-4">
      <p className="text-sm font-semibold text-slate-100">Issues by Category</p>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 12, left: 0, bottom: 12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2a44" />
          <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
          <YAxis stroke="#94a3b8" fontSize={12} />
          <Tooltip
            cursor={{ fill: "rgba(148, 163, 184, 0.1)" }}
            contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
          />
          <Bar dataKey="value" fill="#22d3ee" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SdgChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="glass h-[320px] rounded-2xl p-4">
      <p className="text-sm font-semibold text-slate-100">Issues by SDG Goal</p>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" outerRadius={90}>
            {data.map((_, index) => (
              <Cell key={index} fill={palette[index % palette.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyTrendChart({
  data,
}: {
  data: { week: string; value: number }[];
}) {
  return (
    <div className="glass h-[320px] rounded-2xl p-4">
      <p className="text-sm font-semibold text-slate-100">Weekly Trend</p>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 24, right: 12, left: 0, bottom: 12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2a44" />
          <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} />
          <YAxis stroke="#94a3b8" fontSize={12} />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#38bdf8"
            strokeWidth={3}
            dot={{ r: 4, strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}