// src/app/targets/forecast/forecast-assumptions.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { format, endOfMonth, isBefore, startOfToday, isSameDay } from 'date-fns';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { ForecastAssumptions, PremiumForecastLogic, PremiumBreakdownLogic } from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';

const MAX_FORECAST_DATE = new Date(2026, 11, 31);

const generateFutureMonthEnds = () => {
    const dates: Date[] = [];
    let currentDate = startOfToday();
    
    while (isBefore(currentDate, MAX_FORECAST_DATE)) {
        const monthEnd = endOfMonth(currentDate);
        if (isBefore(startOfToday(), monthEnd) || isSameDay(startOfToday(), monthEnd)) {
             if (isBefore(monthEnd, MAX_FORECAST_DATE) || isSameDay(monthEnd, MAX_FORECAST_DATE)) {
                dates.push(monthEnd);
             }
        }
        currentDate.setMonth(currentDate.getMonth() + 1);
    }
    return dates;
};
const futureMonthEnds = generateFutureMonthEnds();

const isSelectableDate = (date: Date) => {
    return futureMonthEnds.some(d => isSameDay(d, date));
}

interface ForecastAssumptionsProps {
    assumptions: ForecastAssumptions;
    onAssumptionsChange: (assumptions: ForecastAssumptions) => void;
}

export default function ForecastAssumptionsComponent({ assumptions, onAssumptionsChange }: ForecastAssumptionsProps) {
    const { targetDate, premiumForecastLogic, dailyPlatformPremium, premiumBreakdownLogic } = assumptions;

    const [popoverOpen, setPopoverOpen] = React.useState(false);

    const handleDateChange = (date: Date | undefined) => {
        onAssumptionsChange({ ...assumptions, targetDate: date });
        setPopoverOpen(false);
    }

    const handlePremiumForecastLogicChange = (logic: PremiumForecastLogic) => {
        onAssumptionsChange({ ...assumptions, premiumForecastLogic: logic });
    }

    const handleDailyPlatformChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onAssumptionsChange({ ...assumptions, dailyPlatformPremium: parseFloat(e.target.value) || 0 });
    }

    const handlePremiumBreakdownLogicChange = (logic: PremiumBreakdownLogic) => {
        onAssumptionsChange({ ...assumptions, premiumBreakdownLogic: logic });
    }
    
    const today = startOfToday();

    return (
        <Card>
            <CardHeader>
                <CardTitle>预演假设配置</CardTitle>
                <CardDescription>配置您的预测模型参数，实时查看结果</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="forecast-date">1. 设定预演目标日期 (考核节点)</Label>
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                id="forecast-date"
                                variant={"outline"}
                                className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !targetDate && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {targetDate ? format(targetDate, "PPP") : <span>选择一个月末日期</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={targetDate}
                                onSelect={handleDateChange}
                                disabled={(date) => !isSelectableDate(date)}
                                initialFocus
                            />
                            <div className="p-2 border-t">
                                <h4 className="text-sm font-medium mb-2 px-2">快捷选择</h4>
                                <ScrollArea className="h-40">
                                    <div className="grid grid-cols-2 gap-2 pr-2">
                                        {futureMonthEnds.map(date => (
                                            <Button
                                                key={date.toISOString()}
                                                variant="ghost"
                                                size="sm"
                                                className={cn("w-full justify-start", isSameDay(date, targetDate || new Date(0)) && "bg-accent text-accent-foreground")}
                                                onClick={() => handleDateChange(date)}
                                            >
                                                {format(date, 'yyyy-MM-dd')}
                                            </Button>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>

                <div className="space-y-3">
                    <Label>2. 设定总保费达成逻辑</Label>
                    <RadioGroup value={premiumForecastLogic} onValueChange={handlePremiumForecastLogicChange} className="space-y-2">
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="continue_progress" id="continue_progress" />
                            <Label htmlFor="continue_progress" className="font-normal cursor-pointer">当前进度延续</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="daily_platform" id="daily_platform" />
                            <Label htmlFor="daily_platform" className="font-normal flex-1 cursor-pointer">近期日平台</Label>
                            <Input
                                type="number"
                                className="h-8 w-32"
                                placeholder="万元/天"
                                value={dailyPlatformPremium || ''}
                                onChange={handleDailyPlatformChange}
                                onClick={() => handlePremiumForecastLogicChange('daily_platform')}
                            />
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="achieve_initial" id="achieve_initial" />
                            <Label htmlFor="achieve_initial" className="font-normal cursor-pointer">达成年初目标</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="achieve_adjusted" id="achieve_adjusted" />
                            <Label htmlFor="achieve_adjusted" className="font-normal cursor-pointer">达成微调目标</Label>
                        </div>
                    </RadioGroup>
                </div>

                <div className="space-y-3">
                    <Label>3. 设定保费分解逻辑</Label>
                    <RadioGroup value={premiumBreakdownLogic} onValueChange={handlePremiumBreakdownLogicChange} className="space-y-2">
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="ytd_share" id="ytd_share" />
                            <Label htmlFor="ytd_share" className="font-normal cursor-pointer">按最新YTD保费占比</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="pop_share" id="pop_share" />
                            <Label htmlFor="pop_share" className="font-normal cursor-pointer">按最新当周保费占比</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="adjusted_target_share" id="adjusted_target_share" />
                            <Label htmlFor="adjusted_target_share" className="font-normal cursor-pointer">按微调目标占比</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="initial_target_share" id="initial_target_share" />
                            <Label htmlFor="initial_target_share" className="font-normal cursor-pointer">按年初目标占比</Label>
                        </div>
                    </RadioGroup>
                </div>

            </CardContent>
        </Card>
    );
}
