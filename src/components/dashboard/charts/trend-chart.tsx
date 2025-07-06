"use client"

import { useMemo } from "react"
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { InsuranceData } from "@/types"
import { ChartTooltipContent } from "@/components/ui/chart"
import { formatCurrency, formatNumber } from "@/lib/data-utils"

interface TrendChartProps {
  data: InsuranceData[]
}

export default function TrendChart({ data }: TrendChartProps) {
  const chartData = useMemo(() => {
    const groupedData = data.reduce((acc, item) => {
      const period = item['期间'];
      if (!acc[period]) {
        acc[period] = {
          period,
          '保费收入': 0,
          '赔付支出': 0,
        };
      }
      acc[period]['保费收入'] += item['保费收入'];
      acc[period]['赔付支出'] += item['赔付支出'];
      return acc;
    }, {} as { [key: string]: { period: string; '保费收入': number; '赔付支出': number } });
    
    return Object.values(groupedData).sort((a,b) => a.period.localeCompare(b.period));
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>收入与赔付趋势图</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              <YAxis tickFormatter={(value) => formatNumber(value as number)} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              <Tooltip
                content={<ChartTooltipContent 
                    formatter={(value, name) => (
                      <div className="flex flex-col">
                          <span className="text-xs text-muted-foreground">{name}</span>
                          <span className="font-bold">{formatCurrency(value as number)}</span>
                      </div>
                    )}
                    indicator="dot"
                />}
              />
              <Legend />
              <Line type="monotone" dataKey="保费收入" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="赔付支出" stroke="hsl(var(--chart-5))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
