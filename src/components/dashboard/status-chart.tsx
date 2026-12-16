"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function StatusChart({
  data,
}: {
  data: { status: string; value: number }[];
}) {
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 48 }}>
          <CartesianGrid stroke="#d5e0e6" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="status"
            tick={{ fill: "#5b6b75", fontSize: 11 }}
            interval={0}
            angle={-28}
            textAnchor="end"
            height={70}
          />
          <YAxis tick={{ fill: "#5b6b75", fontSize: 12 }} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #d5e0e6",
              boxShadow: "0 10px 30px rgba(28,43,51,0.08)",
            }}
          />
          <Bar dataKey="value" fill="#0f766e" radius={[10, 10, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
