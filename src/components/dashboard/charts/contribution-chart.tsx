"use client"

import { useMemo } from "react"
import { Pie, PieChart, ResponsiveContainer, Tooltip, Legend, Cell } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { InsuranceData } from "@/types"
import { ChartTooltipContent } from "@/components/ui/chart"
import { formatCurrency, formatPercentage } from "@/lib/data-utils"

interface ContributionChartProps {
  data: InsuranceData[]
}

const COLORS = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
];

export default function ContributionChart({ data }: ContributionChartProps) {
  const chartData = useMemo(() => {
    const groupedData = data.reduce((acc, item) => {
      const businessType = item['业务类型'];
      if (!acc[businessType]) {
        acc[businessType] = {
          name: businessType,
          value: 0,
        };
      }
      acc[businessType].value += item['保费收入'];
      return acc;
    }, {} as { [key: string]: { name: string; value: number } });
    
    return Object.values(groupedData);
  }, [data]);

  const totalPremium = useMemo(() => chartData.reduce((sum, item) => sum + item.value, 0), [chartData]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>各业务类型保费收入贡献</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                content={<ChartTooltipContent 
                    formatter={(value, name) => (
                      <div className="flex flex-col">
                          <span className="text-xs text-muted-foreground">{name}</span>
                          <span className="font-bold">{formatCurrency(value as number)} ({formatPercentage((value as number / totalPremium) * 100)})</span>
                      </div>
                    )}
                    indicator="dot"
                />}
              />
              <Legend />
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={100}
                fill="#8884d8"
                labelLine={false}
                label={({ percent }) => formatPercentage(percent*100)}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
