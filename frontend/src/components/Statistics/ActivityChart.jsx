import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDate, formatNumber } from "@/utils/format";

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-[10px] border border-border bg-surface px-3 py-2 text-xs shadow-lift">
      <p className="font-medium text-foreground">{formatDate(d.date, { weekday: "short", month: "short", day: "numeric" })}</p>
      <p className="tabular mt-0.5 text-muted-foreground">{formatNumber(d.words)} words, {d.count} {d.count === 1 ? "run" : "runs"}</p>
    </div>
  );
}

export function ActivityChart({ data = [] }) {
  return (
    <div className="h-[272px] w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -18 }} barCategoryGap="28%">
          <defs>
            <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
          <XAxis
            dataKey="date" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18}
            tick={{ fontSize: 11, fill: "var(--subtle-foreground)" }}
            tickFormatter={(d) => formatDate(d, { month: "short", day: "numeric" })}
          />
          <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fontSize: 11, fill: "var(--subtle-foreground)" }} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", radius: 8 }} />
          <Bar dataKey="words" fill="url(#barFill)" radius={[6, 6, 2, 2]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
