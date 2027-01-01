"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SCurvePoint } from "@/lib/calculations";

interface SCurveChartProps {
  data: SCurvePoint[];
  compact?: boolean;
}

export function SCurveChart({ data, compact = false }: SCurveChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-zinc-100/40 text-xs text-zinc-500">
        Belum ada data mingguan untuk Kurva S.
      </div>
    );
  }

  return (
    <div className={compact ? "h-56 w-full" : "h-80 w-full"}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis
            dataKey="label"
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
          />
          <YAxis
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            domain={[0, 100]}
            unit="%"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              borderColor: "#e4e4e7",
              borderRadius: "8px",
              fontSize: "12px",
              color: "#18181b",
            }}
          />
          {!compact && <Legend wrapperStyle={{ fontSize: "12px" }} />}
          <Line
            type="monotone"
            dataKey="plannedCumulative"
            name="Rencana (%)"
            stroke="#a1a1aa"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={{ r: compact ? 2 : 3 }}
          />
          <Line
            type="monotone"
            dataKey="actualCumulative"
            name="Aktual (%)"
            stroke="#18181b"
            strokeWidth={2.5}
            connectNulls={false}
            dot={{ r: compact ? 3 : 4, fill: "#18181b" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
