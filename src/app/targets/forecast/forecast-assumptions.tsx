// src/app/targets/forecast/forecast-assumptions.tsx
"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, CheckCircle, Circle, Edit, BarChart, Settings, SlidersHorizontal, Share2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { format, endOfMonth, isBefore, startOfToday, isSameDay } from 'date-fns';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { ForecastAssumptions, PremiumForecastLogic, PremiumBreakdownLogic, EarnedPremiumForecastLogic, ExpenseForecastLogic, LossForecastLogic } from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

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
    onSubmit: () => void;
}

const StepHeader = ({ title, isCompleted }: { title: string, isCompleted: boolean }) => (
    <div className="flex items-center">
        {isCompleted ? <CheckCircle className="h-5 w-5 text-green-500 mr-3"/> : <Circle className="h-5 w-5 text-muted-foreground mr-3"/> }
        <span className={cn(isCompleted ? "text-muted-foreground line-through" : "font-semibold")}>{title}</span>
    </div>
);

export default function ForecastAssumptionsComponent({ assumptions, onAssumptionsChange, onSubmit }: ForecastAssumptionsProps) {
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [activeStep, setActiveStep] = useState<string>("step1");
    const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({
        step1: false, step2: false, step3: false, step4: false
    });
    
    const allStepsCompleted = Object.values(completedSteps).every(Boolean);

    const handleStepCompletion = (step: string) => {
        setCompletedSteps(prev => ({...prev, [step]: true}));
        const nextStepIndex = parseInt(step.replace('step', ''), 10);
        if (nextStepIndex < 4) {
            setActiveStep(`step${nextStepIndex + 1}`);
        } else {
            setActiveStep(''); // All steps done
        }
    }

    const StepWrapper = ({ step, title, children }: { step: string, title: string, children: React.ReactNode }) => {
        const isCompleted = completedSteps[step];
        const isEnabled = step === activeStep || isCompleted;

        return (
             <AccordionItem value={step} disabled={!isEnabled}>
                <AccordionTrigger onClick={() => isEnabled && setActiveStep(step)}>
                    <StepHeader title={title} isCompleted={isCompleted} />
                </AccordionTrigger>
                <AccordionContent>
                    <div className="px-1 py-4 space-y-6">
                        {children}
                        <Button onClick={() => handleStepCompletion(step)}>确认并继续</Button>
                    </div>
                </AccordionContent>
            </AccordionItem>
        )
    };


    return (
        <Card>
            <CardHeader>
                <CardTitle>经营预演假设配置</CardTitle>
                <CardDescription>请依次完成以下四个步骤的配置，以生成预演报告</CardDescription>
            </CardHeader>
            <CardContent>
                <Accordion type="single" value={activeStep} onValueChange={setActiveStep} className="w-full">
                    <StepWrapper step="step1" title="第1步：设定签单保费目标">
                        <div className="space-y-2">
                            <Label htmlFor="forecast-date">1.1. 设定预演目标日期 (考核节点)</Label>
                            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                                <PopoverTrigger asChild>
                                    <Button id="forecast-date" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !assumptions.targetDate && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {assumptions.targetDate ? format(assumptions.targetDate, "PPP") : <span>选择一个月末日期</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar mode="single" selected={assumptions.targetDate} onSelect={(d) => onAssumptionsChange({ ...assumptions, targetDate: d })} disabled={(date) => !isSelectableDate(date)} initialFocus />
                                    <div className="p-2 border-t">
                                        <h4 className="text-sm font-medium mb-2 px-2">快捷选择</h4>
                                        <ScrollArea className="h-40"><div className="grid grid-cols-2 gap-2 pr-2">
                                            {futureMonthEnds.map(date => (<Button key={date.toISOString()} variant="ghost" size="sm" className={cn("w-full justify-start", isSameDay(date, assumptions.targetDate || new Date(0)) && "bg-accent text-accent-foreground")} onClick={() => {onAssumptionsChange({ ...assumptions, targetDate: date }); setPopoverOpen(false);}}>{format(date, 'yyyy-MM-dd')}</Button>))}
                                        </div></ScrollArea>
                                    </div>
                                </PopoverContent>
                            </Popover>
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
                    </StepWrapper>

                    <StepWrapper step="step2" title="第2步：设定满期保费预演逻辑">
                         <RadioGroup value={assumptions.earnedPremiumForecastLogic} onValueChange={v => onAssumptionsChange({ ...assumptions, earnedPremiumForecastLogic: v as EarnedPremiumForecastLogic })} className="space-y-2">
                            <div className="flex items-center space-x-2"><RadioGroupItem value="current_rate" id="current_rate_earned" /><Label htmlFor="current_rate_earned" className="font-normal cursor-pointer">按当前日均满期率</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="user_defined" id="user_defined_earned" /><Label htmlFor="user_defined_earned" className="font-normal flex-1 cursor-pointer">自定义满期率</Label><Input type="number" className="h-8 w-32" placeholder="%" value={assumptions.userDefinedEarnedPremiumRatio || ''} onChange={e => onAssumptionsChange({ ...assumptions, userDefinedEarnedPremiumRatio: parseFloat(e.target.value) || null })} onClick={() => onAssumptionsChange({ ...assumptions, earnedPremiumForecastLogic: 'user_defined' })} /></div>
                        </RadioGroup>
                    </StepWrapper>

                    <StepWrapper step="step3" title="第3步：设定费用预演逻辑">
                         <RadioGroup value={assumptions.expenseForecastLogic} onValueChange={v => onAssumptionsChange({ ...assumptions, expenseForecastLogic: v as ExpenseForecastLogic })} className="space-y-2">
                             <div className="flex items-center space-x-2"><RadioGroupItem value="current_rate" id="current_rate_expense" /><Label htmlFor="current_rate_expense" className="font-normal cursor-pointer">按当前费用率</Label></div>
                             <div className="flex items-center space-x-2"><RadioGroupItem value="user_defined" id="user_defined_expense" /><Label htmlFor="user_defined_expense" className="font-normal flex-1 cursor-pointer">自定义费用率</Label><Input type="number" className="h-8 w-32" placeholder="%" value={assumptions.userDefinedExpenseRatio || ''} onChange={e => onAssumptionsChange({ ...assumptions, userDefinedExpenseRatio: parseFloat(e.target.value) || null })} onClick={() => onAssumptionsChange({ ...assumptions, expenseForecastLogic: 'user_defined' })} /></div>
                         </RadioGroup>
                    </StepWrapper>

                     <StepWrapper step="step4" title="第4步：设定赔付预演逻辑">
                          <RadioGroup value={assumptions.lossForecastLogic} onValueChange={v => onAssumptionsChange({ ...assumptions, lossForecastLogic: v as LossForecastLogic })} className="space-y-2">
                             <div className="flex items-center space-x-2"><RadioGroupItem value="current_rate" id="current_rate_loss" /><Label htmlFor="current_rate_loss" className="font-normal cursor-pointer">按当前赔付率</Label></div>
                             <div className="flex items-center space-x-2"><RadioGroupItem value="user_defined" id="user_defined_loss" /><Label htmlFor="user_defined_loss" className="font-normal flex-1 cursor-pointer">自定义赔付率</Label><Input type="number" className="h-8 w-32" placeholder="%" value={assumptions.userDefinedLossRatio || ''} onChange={e => onAssumptionsChange({ ...assumptions, userDefinedLossRatio: parseFloat(e.target.value) || null })} onClick={() => onAssumptionsChange({ ...assumptions, lossForecastLogic: 'user_defined' })} /></div>
                         </RadioGroup>
                    </StepWrapper>
                </Accordion>

                {allStepsCompleted && (
                    <div className="mt-8 pt-6 border-t">
                        <Button size="lg" className="w-full" onClick={onSubmit}>
                            <BarChart className="mr-2" />
                            生成预演报告
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
