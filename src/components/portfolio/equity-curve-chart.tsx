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
import { Card, CardContent } from "@/components/ui/card";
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

  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 space-y-2">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
        {section.subtitle && <p className="text-sm text-muted-foreground">{section.subtitle}</p>}
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          {data.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded border border-dashed text-sm text-muted-foreground">
              Equity curve will render here once closed trades are logged.
            </div>
          ) : (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8c5e35" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#8c5e35" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
                  <XAxis
                    dataKey="point_date"
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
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
                      borderRadius: "4px",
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
                    stroke="#8c5e35"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#equityGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
