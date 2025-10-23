// src/components/dashboard/forecast/forecast-assumptions.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { BarChart, RefreshCcw, Edit, CheckCircle } from 'lucide-react';
import { format, endOfMonth, isBefore, startOfToday, isSameDay, parseISO } from 'date-fns';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { ForecastAssumptions, PremiumForecastLogic, PremiumBreakdownLogic, EarnedPremiumForecastLogic, ExpenseForecastLogic, LossForecastLogic } from '@/lib/types';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useDashboard } from '@/hooks/use-dashboard';
import { formatKpiValue } from '@/lib/data';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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

interface ForecastAssumptionsProps {
    assumptions: ForecastAssumptions;
    onAssumptionsChange: (assumptions: ForecastAssumptions) => void;
    onSubmit: () => void;
    onReset: () => void;
}

const StepHeader = ({ step, title, isCompleted, children }: { step: string, title: string, isCompleted: boolean, children: React.ReactNode }) => (
    <div className="flex items-center justify-between w-full">
        <div className="flex items-center">
            {isCompleted ? (
                <CheckCircle className="h-5 w-5 text-green-500 mr-3 shrink-0"/> 
            ) : (
                <Edit className="h-5 w-5 text-muted-foreground mr-3 shrink-0"/>
            )}
            <span className="font-semibold">{title}</span>
        </div>
        <div className="text-sm text-muted-foreground mr-4 truncate max-w-[200px]">{children}</div>
    </div>
);

export default function ForecastAssumptionsComponent({ assumptions, onAssumptionsChange, onSubmit, onReset }: ForecastAssumptionsProps) {
    const { processedData } = useDashboard();
    
    const isStep1Completed = assumptions.targetDate !== undefined && (assumptions.premiumForecastLogic !== 'daily_platform' || (assumptions.dailyPlatformPremium || 0) > 0);
    const isStep2Completed = assumptions.earnedPremiumForecastLogic !== undefined && (assumptions.earnedPremiumForecastLogic === 'current_rate' || (assumptions.earnedPremiumForecastLogic === 'user_defined' && assumptions.userDefinedEarnedPremiumRatio !== null && assumptions.userDefinedEarnedPremiumRatio > 0));
    const isStep3Completed = assumptions.expenseForecastLogic !== undefined && (assumptions.expenseForecastLogic === 'current_rate' || (assumptions.expenseForecastLogic === 'user_defined' && assumptions.userDefinedExpenseRatio !== null && assumptions.userDefinedExpenseRatio > 0));
    const isStep4Completed = assumptions.lossForecastLogic !== undefined && (assumptions.lossForecastLogic === 'current_rate' || (assumptions.lossForecastLogic === 'user_defined' && assumptions.userDefinedLossRatio !== null && assumptions.userDefinedLossRatio > 0));
    const allStepsCompleted = isStep1Completed && isStep2Completed && isStep3Completed && isStep4Completed;

    const currentEarnedRatio = processedData?.summary.kpis.premium_earned_ratio;
    const currentExpenseRatio = processedData?.summary.kpis.expense_ratio;
    const currentLossRatio = processedData?.summary.kpis.loss_ratio;


    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>经营预演假设配置</CardTitle>
                        <CardDescription>请设定以下四个核心假设，以生成预演报告</CardDescription>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={onReset}><RefreshCcw className="mr-2"/> 重置</Button>
                        <Button size="sm" onClick={onSubmit} disabled={!allStepsCompleted}>
                            <BarChart className="mr-2"/>
                            生成预演报告
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Accordion type="multiple" defaultValue={["step1"]} className="w-full space-y-2">
                    <AccordionItem value="step1">
                        <AccordionTrigger>
                            <StepHeader step="1" title="第1步：设定签单保费目标" isCompleted={isStep1Completed}>
                                <span className="font-semibold">{assumptions.targetDate ? format(assumptions.targetDate, "yyyy-MM-dd") : '未设定'}</span>
                            </StepHeader>
                        </AccordionTrigger>
                        <AccordionContent>
                             <div className="px-1 py-4 grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="forecast-date">1.1. 设定预演目标日期 (考核节点)</Label>
                                    <Select 
                                        value={assumptions.targetDate ? assumptions.targetDate.toISOString() : ""}
                                        onValueChange={(value) => {
                                            if (value) {
                                                onAssumptionsChange({ ...assumptions, targetDate: parseISO(value) })
                                            }
                                        }}
                                    >
                                        <SelectTrigger id="forecast-date" className={cn("w-full justify-start text-left font-normal", !assumptions.targetDate && "text-muted-foreground")}>
                                            <SelectValue placeholder="选择一个月末日期" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {futureMonthEnds.map(date => (
                                                <SelectItem key={date.toISOString()} value={date.toISOString()}>
                                                    {format(date, 'yyyy-MM-dd')}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-3">
                                    <Label>1.2. 设定总保费达成逻辑</Label>
                                    <RadioGroup value={assumptions.premiumForecastLogic} onValueChange={v => onAssumptionsChange({ ...assumptions, premiumForecastLogic: v as PremiumForecastLogic })} className="space-y-2">
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="continue_progress" id="continue_progress" /><Label htmlFor="continue_progress" className="font-normal cursor-pointer">当前进度延续</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="daily_platform" id="daily_platform" /><Label htmlFor="daily_platform" className="font-normal flex-1 cursor-pointer">近期日平台</Label><Input type="number" className="h-8 w-32" placeholder="万元/天" value={assumptions.dailyPlatformPremium || ''} onChange={e => onAssumptionsChange({ ...assumptions, dailyPlatformPremium: parseFloat(e.target.value) || 0 })} onClick={() => onAssumptionsChange({ ...assumptions, premiumForecastLogic: 'daily_platform' })}/></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="achieve_initial" id="achieve_initial" /><Label htmlFor="achieve_initial" className="font-normal cursor-pointer">达成年初目标</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="achieve_adjusted" id="achieve_adjusted" /><Label htmlFor="achieve_adjusted" className="font-normal cursor-pointer">达成微调目标</Label></div>
                                    </RadioGroup>
                                </div>
                                <div className="space-y-3">
                                    <Label>1.3. 设定保费分解逻辑</Label>
                                    <RadioGroup value={assumptions.premiumBreakdownLogic} onValueChange={v => onAssumptionsChange({ ...assumptions, premiumBreakdownLogic: v as PremiumBreakdownLogic })} className="space-y-2">
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="ytd_share" id="ytd_share" /><Label htmlFor="ytd_share" className="font-normal cursor-pointer">按最新YTD保费占比</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="pop_share" id="pop_share" /><Label htmlFor="pop_share" className="font-normal cursor-pointer">按最新当周保费占比</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="adjusted_target_share" id="adjusted_target_share" /><Label htmlFor="adjusted_target_share" className="font-normal cursor-pointer">按微调目标占比</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="initial_target_share" id="initial_target_share" /><Label htmlFor="initial_target_share" className="font-normal cursor-pointer">按年初目标占比</Label></div>
                                    </RadioGroup>
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                    
                     <AccordionItem value="step2">
                         <AccordionTrigger>
                            <StepHeader step="2" title="第2步：设定满期保费预演逻辑" isCompleted={isStep2Completed}>
                                <span className="font-semibold">{assumptions.earnedPremiumForecastLogic === 'current_rate' ? `按当前满期率 (${formatKpiValue(currentEarnedRatio, 'premium_earned_ratio')})` : assumptions.earnedPremiumForecastLogic === 'user_defined' ? `自定义 ${assumptions.userDefinedEarnedPremiumRatio || '??'}%` : '未选择'}</span>
                            </StepHeader>
                        </AccordionTrigger>
                        <AccordionContent>
                            <RadioGroup value={assumptions.earnedPremiumForecastLogic} onValueChange={v => onAssumptionsChange({ ...assumptions, earnedPremiumForecastLogic: v as EarnedPremiumForecastLogic })} className="space-y-2 px-4 py-4">
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="current_rate" id="current_rate_earned" />
                                    <Label htmlFor="current_rate_earned" className="font-normal cursor-pointer">
                                        按当前日均满期率
                                        {currentEarnedRatio !== undefined && (
                                            <span className="text-muted-foreground ml-2">({formatKpiValue(currentEarnedRatio, 'premium_earned_ratio')})</span>
                                        )}
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-2"><RadioGroupItem value="user_defined" id="user_defined_earned" /><Label htmlFor="user_defined_earned" className="font-normal flex-1 cursor-pointer">自定义满期率</Label><Input type="number" className="h-8 w-32" placeholder="%" value={assumptions.userDefinedEarnedPremiumRatio || ''} onChange={e => onAssumptionsChange({ ...assumptions, userDefinedEarnedPremiumRatio: parseFloat(e.target.value) || null })} onClick={() => onAssumptionsChange({ ...assumptions, earnedPremiumForecastLogic: 'user_defined' })} /></div>
                            </RadioGroup>
                        </AccordionContent>
                    </AccordionItem>

                     <AccordionItem value="step3">
                         <AccordionTrigger>
                             <StepHeader step="3" title="第3步：设定费用预演逻辑" isCompleted={isStep3Completed}>
                                 <span className="font-semibold">{assumptions.expenseForecastLogic === 'current_rate' ? `按当前费用率 (${formatKpiValue(currentExpenseRatio, 'expense_ratio')})` : assumptions.expenseForecastLogic === 'user_defined' ? `自定义 ${assumptions.userDefinedExpenseRatio || '??'}%` : '未选择'}</span>
                             </StepHeader>
                         </AccordionTrigger>
                        <AccordionContent>
                             <RadioGroup value={assumptions.expenseForecastLogic} onValueChange={v => onAssumptionsChange({ ...assumptions, expenseForecastLogic: v as ExpenseForecastLogic })} className="space-y-2 px-4 py-4">
                                 <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="current_rate" id="current_rate_expense" />
                                    <Label htmlFor="current_rate_expense" className="font-normal cursor-pointer">
                                        按当前费用率
                                        {currentExpenseRatio !== undefined && (
                                            <span className="text-muted-foreground ml-2">({formatKpiValue(currentExpenseRatio, 'expense_ratio')})</span>
                                        )}
                                    </Label>
                                </div>
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="user_defined" id="user_defined_expense" /><Label htmlFor="user_defined_expense" className="font-normal flex-1 cursor-pointer">自定义费用率</Label><Input type="number" className="h-8 w-32" placeholder="%" value={assumptions.userDefinedExpenseRatio || ''} onChange={e => onAssumptionsChange({ ...assumptions, userDefinedExpenseRatio: parseFloat(e.target.value) || null })} onClick={() => onAssumptionsChange({ ...assumptions, expenseForecastLogic: 'user_defined' })} /></div>
                             </RadioGroup>
                        </AccordionContent>
                    </AccordionItem>
                    
                    <AccordionItem value="step4" className="border-b-0">
                         <AccordionTrigger>
                            <StepHeader step="4" title="第4步：设定赔付预演逻辑" isCompleted={isStep4Completed}>
                                 <span className="font-semibold">{assumptions.lossForecastLogic === 'current_rate' ? `按当前赔付率 (${formatKpiValue(currentLossRatio, 'loss_ratio')})` : assumptions.lossForecastLogic === 'user_defined' ? `自定义 ${assumptions.userDefinedLossRatio || '??'}%` : '未选择'}</span>
                            </StepHeader>
                        </AccordionTrigger>
                        <AccordionContent>
                              <RadioGroup value={assumptions.lossForecastLogic} onValueChange={v => onAssumptionsChange({ ...assumptions, lossForecastLogic: v as LossForecastLogic })} className="space-y-2 px-4 py-4">
                                 <div className="flex items-center space-x-2">
                                     <RadioGroupItem value="current_rate" id="current_rate_loss" />
                                     <Label htmlFor="current_rate_loss" className="font-normal cursor-pointer">
                                        按当前赔付率
                                        {currentLossRatio !== undefined && (
                                            <span className="text-muted-foreground ml-2">({formatKpiValue(currentLossRatio, 'loss_ratio')})</span>
                                        )}
                                     </Label>
                                 </div>
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="user_defined" id="user_defined_loss" /><Label htmlFor="user_defined_loss" className="font-normal flex-1 cursor-pointer">自定义赔付率</Label><Input type="number" className="h-8 w-32" placeholder="%" value={assumptions.userDefinedLossRatio || ''} onChange={e => onAssumptionsChange({ ...assumptions, userDefinedLossRatio: parseFloat(e.target.value) || null })} onClick={() => onAssumptionsChange({ ...assumptions, lossForecastLogic: 'user_defined' })} /></div>
                             </RadioGroup>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </CardContent>
        </Card>
    );
}
