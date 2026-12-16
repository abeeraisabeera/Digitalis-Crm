"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
  Retainer: "#047857",
  "Active Client": "#0f766e",
  "One-Off": "#0891b2",
  "Bid Sent": "#3b82f6",
  Reviewing: "#4f46e5",
  "Warm Lead": "#0ea5e9",
  "On-Hold": "#d97706",
  "Web Down": "#ea580c",
  Follow: "#78716c",
  Fallow: "#a8a29e",
  "Red Flags": "#e11d48",
  Ghosted: "#64748b",
  Lost: "#52525b",
};

const FALLBACK = [
  "#0f766e",
  "#3d6b8a",
  "#5b8a7a",
  "#7c9a8e",
  "#94a3b8",
  "#a78b6d",
  "#c4a574",
  "#8b9dc3",
];

function colorFor(status: string, index: number) {
  return STATUS_COLORS[status] ?? FALLBACK[index % FALLBACK.length];
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #d5e0e6",
  boxShadow: "0 10px 30px rgba(28,43,51,0.08)",
  background: "#fff",
};

export function OutreachVolumeChart({
  data,
}: {
  data: { month: string; label: string; value: number }[];
}) {
  if (data.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-ink-soft">
        No outreach dates recorded yet. Set an Outreach date on contacts to see this chart.
      </p>
    );
  }

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <defs>
            <linearGradient id="outreachFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#0f766e" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#d5e0e6" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#5b6b75", fontSize: 11 }}
            interval="preserveStartEnd"
          />
          <YAxis tick={{ fill: "#5b6b75", fontSize: 12 }} allowDecimals={false} />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(_, payload) =>
              payload?.[0]?.payload?.label ?? ""
            }
            formatter={(value) => [value ?? 0, "Clients outreached"]}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#0f766e"
            strokeWidth={2.5}
            fill="url(#outreachFill)"
            name="Clients outreached"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function OutreachStatusStackChart({
  data,
  statuses,
}: {
  data: Record<string, string | number>[];
  statuses: string[];
}) {
  if (data.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-ink-soft">
        No outreach + status data yet.
      </p>
    );
  }

  return (
    <div className="h-[380px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <CartesianGrid stroke="#d5e0e6" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#5b6b75", fontSize: 11 }}
            interval="preserveStartEnd"
          />
          <YAxis tick={{ fill: "#5b6b75", fontSize: 12 }} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            iconType="circle"
          />
          {statuses.map((status, index) => (
            <Bar
              key={status}
              dataKey={status}
              stackId="outreach"
              fill={colorFor(status, index)}
              radius={
                index === statuses.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]
              }
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function OutreachOutcomeChart({
  data,
}: {
  data: { status: string; value: number }[];
}) {
  if (data.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-ink-soft">
        No outreached clients to summarize.
      </p>
    );
  }

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
        >
          <CartesianGrid stroke="#d5e0e6" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={{ fill: "#5b6b75", fontSize: 12 }} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="status"
            width={110}
            tick={{ fill: "#5b6b75", fontSize: 11 }}
          />
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => [value ?? 0, "Clients"]} />
          <Bar dataKey="value" name="Clients" radius={[0, 8, 8, 0]}>
            {data.map((row, index) => (
              <Cell key={row.status} fill={colorFor(row.status, index)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
