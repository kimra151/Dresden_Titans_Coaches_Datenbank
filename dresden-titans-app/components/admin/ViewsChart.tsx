"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { stroke: "#3d5179", fontSize: 12, tickLine: false, axisLine: false };

/** Nur für die Augen: Die Seite liefert dieselben Zahlen als Tabelle für Screenreader. */
export function ViewsChart({ data }: { data: { label: string; views: number }[] }) {
  return (
    <div className="h-[280px] w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 280 }}>
        <BarChart data={data} accessibilityLayer={false} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#d2d1d2" strokeOpacity={0.5} />
          <XAxis dataKey="label" minTickGap={16} {...AXIS} />
          <YAxis width={36} allowDecimals={false} {...AXIS} />
          <Tooltip
            formatter={(value) => [Number(value).toLocaleString("de-DE"), "Aufrufe"]}
            contentStyle={{ backgroundColor: "#122657", border: "none", borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: "#fff" }}
            itemStyle={{ color: "#fff" }}
            cursor={{ fill: "#e6f4fa" }}
          />
          <Bar dataKey="views" fill="#3075a5" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
