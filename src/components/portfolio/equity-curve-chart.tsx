"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { useInView, useReducedMotion } from "framer-motion";
import { Reveal } from "./fx/reveal";
import { SectionHeader } from "./section-header";
import type { EquityCurveMode } from "@/types/database";
import type { EquityCurvePoint, PortfolioSectionConfig } from "@/types/portfolio";

interface EquityCurveChartProps {
  section: PortfolioSectionConfig;
  data: EquityCurvePoint[];
  mode: EquityCurveMode;
}

export function EquityCurveChart({ section, data, mode }: EquityCurveChartProps) {
  const unitSuffix = mode === "percent" ? "%" : mode === "r_multiple" ? "R" : "";
  const unitPrefix = mode === "currency" ? "$" : "";

  const formatVal = (val: number) => `${unitPrefix}${val > 0 ? "+" : ""}${val}${unitSuffix}`;

  const reduce = useReducedMotion();
  const chartRef = React.useRef<HTMLDivElement>(null);
  const inView = useInView(chartRef, { once: true, margin: "-80px" });

  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
      <SectionHeader title={section.title} subtitle={section.subtitle} icon={TrendingUp} />

      <Reveal y={28}>
        <div className="surface p-3 sm:p-6">
          {data.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-xl border border-dashed text-center text-sm text-muted-foreground sm:h-64">
              Equity curve will render here once closed trades are logged.
            </div>
          ) : (
            <div ref={chartRef} className="h-56 w-full sm:h-72 lg:h-80">
              {inView && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
                    <XAxis
                      dataKey="point_date"
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
                      className="fill-muted-foreground"
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `${unitPrefix}${v}${unitSuffix}`}
                      className="fill-muted-foreground"
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "8px",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--card)",
                        color: "var(--card-foreground)",
                        fontSize: "12px",
                      }}
                      formatter={(value: number) => [formatVal(Number(value)), "Cumulative"]}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulative_value"
                      stroke="var(--primary)"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#equityGradient)"
                      isAnimationActive={!reduce}
                      animationDuration={1600}
                      animationEasing="ease-out"
                      dot={
                        data.length <= 40
                          ? { r: 3, strokeWidth: 2, stroke: "var(--primary)", fill: "var(--card)" }
                          : false
                      }
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}
